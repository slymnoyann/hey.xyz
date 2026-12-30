import { fetchGoogleNews } from "./googleNewsHttp.ts";

const GOOGLE_NEWS_HOST = "news.google.com";
const PREFIX_BYTES = String.fromCharCode(0x08, 0x13, 0x22);
const SUFFIX_BYTES = String.fromCharCode(0xd2, 0x01, 0x00);
const BATCH_EXECUTE_URL =
  "https://news.google.com/_/DotsSplashUi/data/batchexecute?rpcids=Fbv4je";

const isHttpUrl = (value: string): boolean => /^https?:\/\//i.test(value);

const unescapeHtml = (value: string): string =>
  value
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");

const extractArticleId = (sourceUrl: string): string | null => {
  try {
    const url = new URL(sourceUrl);

    if (url.hostname.replace(/^www\./, "") !== GOOGLE_NEWS_HOST) {
      return null;
    }

    const pathParts = url.pathname.split("/").filter(Boolean);
    const articlesIndex = pathParts.indexOf("articles");

    if (articlesIndex === -1 || articlesIndex >= pathParts.length - 1) {
      return null;
    }

    return pathParts[articlesIndex + 1] ?? null;
  } catch {
    return null;
  }
};

const buildArticlePageUrl = (sourceUrl: string): string => {
  const url = new URL(sourceUrl);

  if (!url.searchParams.has("hl")) {
    url.searchParams.set("hl", "en-US");
  }

  if (!url.searchParams.has("gl")) {
    url.searchParams.set("gl", "US");
  }

  if (!url.searchParams.has("ceid")) {
    url.searchParams.set("ceid", "US:en");
  }

  return url.toString();
};

const decodeOffline = (articleId: string): string | null => {
  let decoded: string;

  try {
    decoded = atob(articleId);
  } catch {
    return null;
  }

  if (decoded.startsWith(PREFIX_BYTES)) {
    decoded = decoded.substring(PREFIX_BYTES.length);
  }

  if (decoded.endsWith(SUFFIX_BYTES)) {
    decoded = decoded.substring(0, decoded.length - SUFFIX_BYTES.length);
  }

  if (decoded.length === 0) {
    return null;
  }

  const bytes = Uint8Array.from(decoded, (char) => char.charCodeAt(0));
  const lengthByte = bytes[0];

  if (lengthByte === undefined) {
    return null;
  }

  if (lengthByte >= 0x80) {
    decoded = decoded.substring(2, lengthByte + 2);
  } else {
    decoded = decoded.substring(1, lengthByte + 1);
  }

  if (!isHttpUrl(decoded)) {
    return null;
  }

  return decoded;
};

const parseBatchExecuteResponse = (text: string): string | null => {
  const cleaned = text.replace(/^\)\]\}'\n?/, "");

  for (const line of cleaned.split("\n")) {
    if (!line.startsWith("[[")) {
      continue;
    }

    try {
      const outer = JSON.parse(line) as unknown[];

      for (const row of outer) {
        if (!Array.isArray(row)) {
          continue;
        }

        if (
          row[0] === "wrb.fr" &&
          row[1] === "Fbv4je" &&
          typeof row[2] === "string"
        ) {
          const inner = JSON.parse(row[2]) as unknown[];

          if (typeof inner[1] === "string" && isHttpUrl(inner[1])) {
            return inner[1];
          }
        }
      }
    } catch {}
  }

  const legacyHeader = '["garturlres","';
  const legacyFooter = '",';

  if (text.includes(legacyHeader)) {
    const start = text.substring(
      text.indexOf(legacyHeader) + legacyHeader.length
    );
    const url = start.substring(0, start.indexOf(legacyFooter));

    if (isHttpUrl(url)) {
      return url;
    }
  }

  return null;
};

const postBatchExecute = async (
  payload: string,
  referer: string
): Promise<string | null> => {
  try {
    const response = await fetchGoogleNews(BATCH_EXECUTE_URL, {
      body: `f.req=${encodeURIComponent(payload)}`,
      headers: {
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        Referer: referer
      },
      method: "POST"
    });

    if (!response.ok) {
      return null;
    }

    return parseBatchExecuteResponse(await response.text());
  } catch {
    return null;
  }
};

const fetchDecodedFromArticlePage = async (
  sourceUrl: string
): Promise<string | null> => {
  const articlePageUrl = buildArticlePageUrl(sourceUrl);

  let pageResponse: Response;

  try {
    pageResponse = await fetchGoogleNews(articlePageUrl, { method: "GET" });
  } catch {
    return null;
  }

  if (!pageResponse.ok) {
    return null;
  }

  const html = await pageResponse.text();
  const match = html.match(/data-p="([^"]+)"/);

  if (!match?.[1]) {
    return null;
  }

  const rawData = unescapeHtml(match[1]).replace("%.@.", '["garturlreq",');

  let requestObject: unknown[];

  try {
    requestObject = JSON.parse(rawData) as unknown[];
  } catch {
    return null;
  }

  if (!Array.isArray(requestObject) || requestObject.length < 2) {
    return null;
  }

  const innerPayload = JSON.stringify([
    ...requestObject.slice(0, -6),
    ...requestObject.slice(-2)
  ]);
  const batchPayload = JSON.stringify([
    [["Fbv4je", innerPayload, null, "generic"]]
  ]);

  return postBatchExecute(batchPayload, articlePageUrl);
};

const fetchDecodedStaticBatchExecute = async (
  articleId: string,
  referer: string
): Promise<string | null> => {
  const payload =
    '[[["Fbv4je","[\\"garturlreq\\",[[\\"en-US\\",\\"US\\",[\\"FINANCE_TOP_INDICES\\",\\"WEB_TEST_1_0_0\\"],null,null,1,1,\\"US:en\\",null,180,null,null,null,null,null,0,null,null,[1608992183,723341000]],\\"en-US\\",\\"US\\",1,[2,3,4,8],1,0,\\"655000234\\",0,0,null,0],\\"' +
    articleId +
    '\\"]",null,"generic"]]]';

  return postBatchExecute(payload, referer);
};

export const decodeGoogleNewsUrl = async (
  sourceUrl: string
): Promise<string | null> => {
  try {
    const articleId = extractArticleId(sourceUrl);

    if (!articleId) {
      return isHttpUrl(sourceUrl) ? sourceUrl : null;
    }

    const offlineUrl = decodeOffline(articleId);

    if (offlineUrl) {
      return offlineUrl;
    }

    const articlePageUrl = buildArticlePageUrl(sourceUrl);
    const dynamicUrl = await fetchDecodedFromArticlePage(sourceUrl);

    if (dynamicUrl) {
      return dynamicUrl;
    }

    return fetchDecodedStaticBatchExecute(articleId, articlePageUrl);
  } catch {
    return null;
  }
};

export const resolveGoogleNewsArticleUrl = async (
  rssLink: string,
  sourceUrl?: string
): Promise<string> => {
  try {
    const decoded = await decodeGoogleNewsUrl(rssLink);

    if (decoded) {
      return decoded;
    }
  } catch {
    // Fall through to RSS or publisher URL.
  }

  if (sourceUrl && isHttpUrl(sourceUrl)) {
    return sourceUrl;
  }

  return rssLink;
};
