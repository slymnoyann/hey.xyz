import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONSTANTS_PATH = path.join(
  __dirname,
  "../supabase/functions/_shared/heyLensConstants.ts"
);

const BROWSER_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36";

const FEED_FETCH_ATTEMPTS = 3;
const FEED_FETCH_TIMEOUT_MS = 9000;
const UNFURL_ATTEMPTS = 2;
const UNFURL_TIMEOUT_MS = 9000;
const CONCURRENCY = 5;
const ARTICLES_PER_FEED = 2;

const RETRYABLE_STATUSES = new Set([403, 408, 425, 429, 500, 502, 503, 520]);

const readArgs = () => {
  const args = process.argv.slice(2);
  const options = { baseUrl: "http://localhost:4783", candidates: null };

  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "--base") {
      options.baseUrl = args[index + 1] ?? options.baseUrl;
    }

    if (args[index] === "--candidates") {
      options.candidates = args[index + 1] ?? null;
    }
  }

  return options;
};

const parseFeedGroups = (source) => {
  const groups = [];
  const blockPattern =
    /export const RSS_([A-Z0-9_]+)_FEED_URLS = \[([\s\S]*?)\] as const;/g;
  let block = blockPattern.exec(source);

  while (block) {
    const group = block[1].toLowerCase();
    const feeds = [];
    const entryPattern = /\{\s*label:\s*"([^"]+)",\s*url:\s*"([^"]+)"\s*\}/g;
    let entry = entryPattern.exec(block[2]);

    while (entry) {
      feeds.push({ label: entry[1], url: entry[2] });
      entry = entryPattern.exec(block[2]);
    }

    groups.push({ feeds, group });
    block = blockPattern.exec(source);
  }

  return groups;
};

const readCandidateGroups = (filePath) => {
  const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));

  if (Array.isArray(raw)) {
    return [{ feeds: raw, group: "candidates" }];
  }

  return Object.entries(raw).map(([group, feeds]) => ({
    feeds: feeds.map((feed) =>
      typeof feed === "string" ? { label: feed, url: feed } : feed
    ),
    group
  }));
};

const withTimeout = async (timeoutMs, run) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await run(controller.signal);
  } finally {
    clearTimeout(timeoutId);
  }
};

const fetchFeedText = async (url) => {
  let lastError = "unknown";

  for (let attempt = 0; attempt < FEED_FETCH_ATTEMPTS; attempt += 1) {
    try {
      const response = await withTimeout(FEED_FETCH_TIMEOUT_MS, (signal) =>
        fetch(url, {
          headers: {
            accept:
              "application/rss+xml,application/atom+xml,application/xml;q=0.9,*/*;q=0.8",
            "accept-language": "en-US,en;q=0.9",
            cookie: "CONSENT=YES+",
            "user-agent": BROWSER_USER_AGENT
          },
          redirect: "follow",
          signal
        })
      );

      if (response.ok) {
        return { ok: true, text: await response.text() };
      }

      lastError = `HTTP ${response.status}`;

      if (
        !RETRYABLE_STATUSES.has(response.status) ||
        attempt === FEED_FETCH_ATTEMPTS - 1
      ) {
        return { error: lastError, ok: false };
      }
    } catch (error) {
      lastError =
        error?.name === "AbortError" ? "timeout" : String(error?.message);
    }

    await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
  }

  return { error: lastError, ok: false };
};

const firstArticleLinks = (xml) => {
  const items = [...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)].map(
    (match) => match[0]
  );

  if (items.length === 0) {
    items.push(
      ...[...xml.matchAll(/<entry[\s>][\s\S]*?<\/entry>/gi)].map(
        (match) => match[0]
      )
    );
  }

  const links = [];

  for (const item of items) {
    let link = null;
    const plain = item.match(
      /<link[^>]*>\s*(?:<!\[CDATA\[)?([^<\]\s][^<\]]*?)(?:\]\]>)?\s*<\/link>/i
    );

    if (plain) {
      link = plain[1].trim();
    }

    if (!link) {
      const hrefs = [...item.matchAll(/<link[^>]*href="([^"]+)"/gi)];
      const pick =
        hrefs.find((href) => /rel="alternate"/i.test(href[0])) ?? hrefs[0];

      if (pick) {
        link = pick[1].trim();
      }
    }

    if (
      !link &&
      /<guid[^>]*isPermaLink="true"[^>]*>([^<]+)<\/guid>/i.test(item)
    ) {
      link = item
        .match(/<guid[^>]*isPermaLink="true"[^>]*>([^<]+)<\/guid>/i)[1]
        .trim();
    }

    if (link && /^https?:/i.test(link)) {
      links.push(link);
    }

    if (links.length >= ARTICLES_PER_FEED) {
      break;
    }
  }

  return links;
};

const testUnfurl = async (baseUrl, articleUrl) => {
  for (let attempt = 0; attempt < UNFURL_ATTEMPTS; attempt += 1) {
    try {
      const response = await withTimeout(UNFURL_TIMEOUT_MS, (signal) =>
        fetch(`${baseUrl}/unfurl?url=${encodeURIComponent(articleUrl)}`, {
          signal
        })
      );

      if (response.status === 200) {
        const payload = await response.json().catch(() => null);

        if (payload && (payload.title || payload.thumbnail_url)) {
          return {
            hasImage: Boolean(payload.thumbnail_url),
            ok: true,
            status: 200
          };
        }
      }

      if (attempt === UNFURL_ATTEMPTS - 1) {
        return { ok: false, status: response.status };
      }
    } catch (error) {
      if (attempt === UNFURL_ATTEMPTS - 1) {
        return {
          error:
            error?.name === "AbortError" ? "timeout" : String(error?.message),
          ok: false,
          status: 0
        };
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 1500));
  }

  return { ok: false, status: 0 };
};

const classify = (feedResult) => {
  if (!feedResult.ok) {
    return { label: `FEED_FAIL(${feedResult.error})`, rank: 0 };
  }

  const links = firstArticleLinks(feedResult.text);

  if (links.length === 0) {
    return { label: "FEED_EMPTY", rank: 0 };
  }

  return { links, rank: 1 };
};

const inspectFeed = async (baseUrl, feed) => {
  const feedResult = await fetchFeedText(feed.url);
  const classified = classify(feedResult);

  if (classified.rank === 0) {
    return { ...feed, verdict: classified.label };
  }

  let lastStatus = 0;
  let probe = { ok: false, status: 0 };

  for (const link of classified.links) {
    probe = await testUnfurl(baseUrl, link);

    if (probe.ok) {
      return {
        ...feed,
        verdict: probe.hasImage ? "PREVIEW_IMG" : "PREVIEW_TEXT"
      };
    }

    lastStatus = probe.status;
  }

  return { ...feed, verdict: `NO_PREVIEW(${lastStatus})` };
};

const runPool = async (items, concurrency, worker) => {
  const results = new Array(items.length);
  let cursor = 0;

  const run = async () => {
    while (true) {
      const index = cursor;
      cursor += 1;

      if (index >= items.length) {
        return;
      }

      results[index] = await worker(items[index], index);
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, run)
  );

  return results;
};

const main = async () => {
  const options = readArgs();
  const source = fs.readFileSync(CONSTANTS_PATH, "utf8");
  const groups = options.candidates
    ? readCandidateGroups(options.candidates)
    : parseFeedGroups(source);

  const rows = [];

  for (const group of groups) {
    const results = await runPool(group.feeds, CONCURRENCY, (feed, index) =>
      inspectFeed(options.baseUrl, feed).then((row) => {
        console.log(
          `${group.group} [${index + 1}/${group.feeds.length}] ${feed.label} -> ${row.verdict}`
        );
        return { ...row, group: group.group };
      })
    );

    rows.push(...results);
  }

  const failing = rows.filter(
    (row) => row.verdict !== "PREVIEW_IMG" && row.verdict !== "PREVIEW_TEXT"
  );
  const textOnly = rows.filter((row) => row.verdict === "PREVIEW_TEXT");

  console.log("\n===== NO PREVIEW =====");

  for (const row of failing) {
    console.log(`${row.group} | ${row.label} | ${row.verdict} | ${row.url}`);
  }

  console.log("\n===== PREVIEW TEXT ONLY (no image) =====");

  for (const row of textOnly) {
    console.log(`${row.group} | ${row.label} | ${row.url}`);
  }

  console.log(
    `\nTOTAL ${rows.length} | PREVIEW ${rows.length - failing.length} | NO_PREVIEW ${failing.length}`
  );

  if (failing.length > 0) {
    process.exitCode = 1;
  }
};

await main();
