#!/usr/bin/env node
/**
 * Submit every URL listed in the live Hey sitemaps to IndexNow.
 * The key file must already be reachable at KEY_LOCATION (plain text body).
 */
const SITE_URL = (
  process.env.SITEMAP_SITE_URL ??
  process.env.VITE_SITE_URL ??
  "https://hey.xyz"
).replace(/\/$/, "");

const KEY = "your-indexnow-key";
const KEY_LOCATION = `${SITE_URL}/${KEY}.txt`;
const HOST = new URL(SITE_URL).host;
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
const BATCH_SIZE = 10_000;

const SITEMAP_ROOTS = [
  `${SITE_URL}/sitemap-static.xml`,
  `${SITE_URL}/sitemap-profile.xml`,
  `${SITE_URL}/sitemap-group.xml`,
  `${SITE_URL}/sitemap-post.xml`,
  `${SITE_URL}/sitemap-video.xml`,
  `${SITE_URL}/stocks-sitemap`,
  `${SITE_URL}/bridge-sitemap`
];

const decodeXml = (value) =>
  value
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'");

const readLocs = (xml) =>
  [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((match) =>
    decodeXml(match[1].trim())
  );

const fetchText = async (url) => {
  const response = await fetch(url, {
    headers: {
      "user-agent": "HeyIndexNow/1.0 (+https://hey.xyz/)"
    }
  });

  if (!response.ok) {
    throw new Error(`${url} returned ${response.status}`);
  }

  return response.text();
};

const assertKeyIsHosted = async () => {
  const response = await fetch(KEY_LOCATION, {
    headers: { "user-agent": "HeyIndexNow/1.0 (+https://hey.xyz/)" }
  });
  const body = (await response.text()).trim();

  if (!response.ok || body !== KEY) {
    throw new Error(
      `IndexNow key is not live at ${KEY_LOCATION} (status ${response.status}). Deploy public/${KEY}.txt before submitting.`
    );
  }
};

const collectUrls = async () => {
  const pageUrls = new Set();
  const pending = [...SITEMAP_ROOTS];
  const seenSitemaps = new Set();

  while (pending.length > 0) {
    const batch = pending.splice(0, 8);

    await Promise.all(
      batch.map(async (sitemapUrl) => {
        if (seenSitemaps.has(sitemapUrl)) {
          return;
        }

        seenSitemaps.add(sitemapUrl);
        const xml = await fetchText(sitemapUrl);
        const locs = readLocs(xml).filter((loc) => {
          try {
            return new URL(loc).host === HOST;
          } catch {
            return false;
          }
        });

        if (xml.includes("<sitemapindex")) {
          pending.push(...locs);
          return;
        }

        for (const loc of locs) {
          const path = new URL(loc).pathname;

          if (path.startsWith("/og/")) {
            continue;
          }

          pageUrls.add(loc);
        }
      })
    );

    console.log(
      `IndexNow: read ${seenSitemaps.size} sitemap(s), ${pageUrls.size.toLocaleString()} URL(s)`
    );
  }

  return [...pageUrls];
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isVerificationPending = (status, body) =>
  status === 403 && body.includes("SiteVerificationNotCompleted");

const submitBatch = async (urlList) => {
  const maxAttempts = 8;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const response = await fetch(INDEXNOW_ENDPOINT, {
      body: JSON.stringify({
        host: HOST,
        key: KEY,
        keyLocation: KEY_LOCATION,
        urlList
      }),
      headers: { "content-type": "application/json; charset=utf-8" },
      method: "POST"
    });
    const responseBody = (await response.text()).trim();
    const retryable =
      response.status === 429 ||
      isVerificationPending(response.status, responseBody);

    if (retryable && attempt < maxAttempts) {
      const waitMs =
        response.status === 429 ? attempt * 5_000 : attempt * 20_000;
      console.log(
        `IndexNow: ${response.status} for ${urlList.length.toLocaleString()} URL(s), retrying in ${waitMs}ms`
      );
      await sleep(waitMs);
      continue;
    }

    if (response.status !== 200 && response.status !== 202) {
      throw new Error(
        `IndexNow rejected ${urlList.length} URL(s) with ${response.status}${responseBody ? `: ${responseBody}` : ""}`
      );
    }

    return response.status;
  }

  throw new Error("IndexNow did not accept the submission");
};

const urls = await (async () => {
  await assertKeyIsHosted();
  return collectUrls();
})();

if (urls.length === 0) {
  throw new Error("No sitemap URLs to submit");
}

let submitted = 0;

console.log("IndexNow: confirming site ownership with one URL");
await submitBatch([urls[0]]);

for (let offset = 0; offset < urls.length; offset += BATCH_SIZE) {
  const urlList = urls.slice(offset, offset + BATCH_SIZE);
  const status = await submitBatch(urlList);
  submitted += urlList.length;
  console.log(
    `IndexNow: ${status} (${submitted.toLocaleString()}/${urls.length.toLocaleString()})`
  );
}

console.log(`IndexNow: submitted ${submitted.toLocaleString()} URL(s)`);
