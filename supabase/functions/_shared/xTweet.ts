const X_CREATE_TWEET_URL = "https://api.x.com/2/tweets";

/** X counts each URL as 23 characters (t.co). */
const X_URL_WEIGHTED_LENGTH = 23;
const X_MAX_TWEET_LENGTH = 280;

interface XOAuth1Credentials {
  accessToken: string;
  accessTokenSecret: string;
  apiKey: string;
  apiSecret: string;
}

export interface PostTweetResult {
  tweetId: string;
  tweetText: string;
}

const percentEncode = (value: string): string =>
  encodeURIComponent(value).replace(
    /[!'()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`
  );

const createNonce = (): string => {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    ""
  );
};

const hmacSha1Base64 = async (
  key: string,
  message: string
): Promise<string> => {
  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(key),
    { hash: "SHA-1", name: "HMAC" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    cryptoKey,
    encoder.encode(message)
  );
  const bytes = new Uint8Array(signature);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
};

const buildOAuth1AuthorizationHeader = async (
  method: string,
  url: string,
  credentials: XOAuth1Credentials
): Promise<string> => {
  const oauthParams: Record<string, string> = {
    oauth_consumer_key: credentials.apiKey,
    oauth_nonce: createNonce(),
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
    oauth_token: credentials.accessToken,
    oauth_version: "1.0"
  };

  const parameterString = Object.keys(oauthParams)
    .sort()
    .map(
      (key) => `${percentEncode(key)}=${percentEncode(oauthParams[key] ?? "")}`
    )
    .join("&");

  const signatureBaseString = [
    method.toUpperCase(),
    percentEncode(url),
    percentEncode(parameterString)
  ].join("&");

  const signingKey = `${percentEncode(credentials.apiSecret)}&${percentEncode(
    credentials.accessTokenSecret
  )}`;

  oauthParams.oauth_signature = await hmacSha1Base64(
    signingKey,
    signatureBaseString
  );

  const headerParams = Object.keys(oauthParams)
    .sort()
    .map(
      (key) =>
        `${percentEncode(key)}="${percentEncode(oauthParams[key] ?? "")}"`
    )
    .join(", ");

  return `OAuth ${headerParams}`;
};

const measureTweetLength = (text: string): number => {
  const urls = text.match(/https?:\/\/[^\s]+/gi) ?? [];
  let length = text.length;

  for (const url of urls) {
    length = length - url.length + X_URL_WEIGHTED_LENGTH;
  }

  return length;
};

const truncateTitleForTweet = (
  title: string,
  prefix: string,
  linkBlock: string
): string => {
  let titlePart = title.trim();
  let tweet = `${prefix}${titlePart}${linkBlock}`;

  if (measureTweetLength(tweet) <= X_MAX_TWEET_LENGTH) {
    return titlePart;
  }

  while (titlePart.length > 1) {
    titlePart = `${titlePart.slice(0, -2).trimEnd()}…`;
    tweet = `${prefix}${titlePart}${linkBlock}`;
    if (measureTweetLength(tweet) <= X_MAX_TWEET_LENGTH) {
      return titlePart;
    }
  }

  return "…";
};

export const formatRssTweetText = (
  title: string,
  sourceName: string,
  heyUrl: string
): string => {
  const prefix = "📰 ";
  const trimmedSource = sourceName.trim();
  const sourceLine =
    trimmedSource.length > 0 ? `\n\nSource: ${trimmedSource}` : "";
  const linkBlock = `${sourceLine}\n${heyUrl}`;
  const titlePart = truncateTitleForTweet(title, prefix, linkBlock);
  return `${prefix}${titlePart}${linkBlock}`;
};

export const resolveXCredentials = (): XOAuth1Credentials | null => {
  const apiKey = Deno.env.get("X_API_KEY")?.trim() ?? "";
  const apiSecret = Deno.env.get("X_API_SECRET")?.trim() ?? "";
  const accessToken = Deno.env.get("X_ACCESS_TOKEN")?.trim() ?? "";
  const accessTokenSecret = Deno.env.get("X_ACCESS_TOKEN_SECRET")?.trim() ?? "";
  const postingEnabled = Deno.env.get("X_POSTING_ENABLED")?.trim();

  if (postingEnabled === "false" || postingEnabled === "0") {
    return null;
  }

  if (!apiKey || !apiSecret || !accessToken || !accessTokenSecret) {
    return null;
  }

  return {
    accessToken,
    accessTokenSecret,
    apiKey,
    apiSecret
  };
};

export const postTweet = async (
  text: string,
  credentials: XOAuth1Credentials
): Promise<PostTweetResult> => {
  const authorization = await buildOAuth1AuthorizationHeader(
    "POST",
    X_CREATE_TWEET_URL,
    credentials
  );

  const response = await fetch(X_CREATE_TWEET_URL, {
    body: JSON.stringify({ text }),
    headers: {
      Authorization: authorization,
      "Content-Type": "application/json"
    },
    method: "POST"
  });

  const payload = (await response.json().catch(() => null)) as {
    data?: { id?: string; text?: string };
    detail?: string;
    errors?: Array<{ detail?: string; message?: string; title?: string }>;
    title?: string;
  } | null;

  if (!response.ok) {
    const errorDetail =
      payload?.errors?.[0]?.detail ??
      payload?.errors?.[0]?.message ??
      payload?.detail ??
      payload?.title ??
      `X API HTTP ${response.status}`;
    throw new Error(errorDetail);
  }

  const tweetId = payload?.data?.id?.trim() ?? "";
  if (!tweetId) {
    throw new Error("X API response missing tweet id");
  }

  return {
    tweetId,
    tweetText: payload?.data?.text?.trim() || text
  };
};
