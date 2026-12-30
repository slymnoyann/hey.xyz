#!/usr/bin/env node
import { readFileSync } from "node:fs";
import {
  access,
  mkdir,
  readdir,
  readFile,
  rename,
  rm,
  unlink,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  accountIsGone,
  accountIsNew,
  createdAtDay,
  SEO_INDEX_POLICY,
  shouldNoindexAccount,
  usernameLooksAutomated
} from "./seoIndexPolicy.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const DIST_DIR = path.resolve(ROOT_DIR, "dist");
const STATE_DIR = path.resolve(__dirname, "data");
const STATE_PATH = path.resolve(STATE_DIR, "sitemap-state.json");

const LENS_API_URL = "https://api.lens.xyz/graphql";
const HEY_APP = "0x1eFA8F82d9E919F6b6A5f1701131c9Cb1a943BAA";
const NORMALIZED_HEY_APP = HEY_APP.toLowerCase();
const BLOCKED_SITEMAP_APP_NAMES = new Set(["gallery publisher"]);
const MAX_URLS_PER_FILE = 8000;
const PAGE_SIZE = "FIFTY";
const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";

/** Configurable sitemap inclusion thresholds (override via env vars). */
const SITEMAP_PROFILE_MIN_FOLLOWERS =
  Number.parseInt(process.env.SITEMAP_PROFILE_MIN_FOLLOWERS ?? "", 10) ||
  SEO_INDEX_POLICY.minFollowers;
const SITEMAP_PROFILE_MIN_ORIGINAL_POSTS =
  Number.parseInt(process.env.SITEMAP_PROFILE_MIN_ORIGINAL_POSTS ?? "", 10) ||
  1;
const SITEMAP_PROFILE_MIN_AGE_DAYS =
  Number.parseInt(process.env.SITEMAP_PROFILE_MIN_AGE_DAYS ?? "", 10) ||
  SEO_INDEX_POLICY.minAccountAgeDays;
const SITEMAP_PROFILE_REQUIRE_BIO =
  process.env.SITEMAP_PROFILE_REQUIRE_BIO !== "0";
const SITEMAP_POST_MIN_ENGAGEMENT =
  Number.parseInt(process.env.SITEMAP_POST_MIN_ENGAGEMENT ?? "", 10) || 2;
const SITEMAP_GROUP_REQUIRE_DESCRIPTION =
  process.env.SITEMAP_GROUP_REQUIRE_DESCRIPTION !== "0";

const profileQualifiesForSitemap = (createdAt, stats) => {
  if (!stats) {
    return false;
  }
  if (shouldNoindexAccount(createdAt, stats)) {
    return false;
  }
  const created = Date.parse(String(createdAt || ""));
  if (Number.isFinite(created)) {
    const ageDays = (Date.now() - created) / 86_400_000;
    if (ageDays < SITEMAP_PROFILE_MIN_AGE_DAYS) {
      return false;
    }
  }
  if ((stats.followers ?? 0) < SITEMAP_PROFILE_MIN_FOLLOWERS) {
    return false;
  }
  if ((stats.originalPosts ?? 0) < SITEMAP_PROFILE_MIN_ORIGINAL_POSTS) {
    return false;
  }
  if (SITEMAP_PROFILE_REQUIRE_BIO && String(stats.bio ?? "").trim() === "") {
    return false;
  }
  return true;
};

const postEngagementScore = (item) => {
  const stats = item?.stats;
  if (!stats || typeof stats !== "object") {
    return 0;
  }
  return (
    (Number(stats.upvotes) || 0) +
    (Number(stats.comments) || 0) +
    (Number(stats.reposts) || 0) +
    (Number(stats.quotes) || 0)
  );
};

/**
 * Pages that answer 404 for every reader (`src/data/hiddenProfilePages.json`),
 * so they must not be advertised in a sitemap a crawler reports back as
 * "submitted URL not found".
 */
const hiddenProfileHandles = JSON.parse(
  readFileSync(path.join(ROOT_DIR, "src/data/hiddenProfilePages.json"), "utf8")
).hiddenProfileHandles;
const HIDDEN_PROFILE_PATHS = new Set(
  hiddenProfileHandles.map((handle) => `/u/${handle.toLowerCase()}`)
);
const isHiddenProfilePath = (pathname) =>
  HIDDEN_PROFILE_PATHS.has(pathname.toLowerCase());

const STATIC_PATHS = [
  "/",
  "/how-it-works",
  "/developer",
  "/social-payment",
  "/social-payment/leaderboard",
  "/leaderboard",
  "/user-rewards",
  "/referral",
  "/premium",
  "/support",
  "/terms",
  "/privacy",
  "/guidelines",
  "/copyright",
  "/community",
  "/embed",
  "/bot",
  "/llms.txt"
];

const SITEMAP_POSTS_QUERY = `
  query SitemapPosts($request: PostsRequest!) {
    posts(request: $request) {
      items {
        ... on Post {
          slug
          timestamp
          isDeleted
          commentOn { id }
          stats {
            comments
            quotes
            reposts
            upvotes: reactions(request: { type: UPVOTE })
          }
          app {
            address
            metadata {
              name
            }
          }
          author {
            address
            owner
            createdAt
            metadata { name }
            username(request: { autoResolve: true }) {
              localName
            }
          }
          metadata {
            ... on TextOnlyMetadata { content }
            ... on ImageMetadata {
              content
              image { item altTag }
              attachments {
                ... on MediaImage { item altTag }
              }
            }
            ... on VideoMetadata {
              content
              title
              video { item cover duration }
            }
            ... on ArticleMetadata { content title }
            ... on LinkMetadata { content }
            ... on StoryMetadata { content }
            ... on AudioMetadata { content }
            ... on EmbedMetadata { content }
          }
        }
        ... on Repost {
          slug
          isDeleted
          app {
            address
            metadata {
              name
            }
          }
          author {
            address
            owner
            createdAt
            metadata { name }
            username(request: { autoResolve: true }) {
              localName
            }
          }
        }
      }
      pageInfo {
        next
      }
    }
  }
`;

/** Cap for ritual / near-empty captions (matches public/og/bootstrap.php). */
const SEO_MIN_SUBSTANTIVE_CHARS = 40;

const stripMarkdownLite = (value) =>
  String(value || "")
    .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/[*_`>#]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Drop thin "gm"-style captions from new sitemap entries.
 * Media-only (empty text) posts stay eligible.
 */
const isThinSitemapPost = (item) => {
  const metadata = item?.metadata;
  if (!metadata || typeof metadata !== "object") {
    return false;
  }

  const plain = stripMarkdownLite(
    metadata.content || metadata.title || ""
  ).toLowerCase();

  if (!plain) {
    return false;
  }

  const normalized = plain
    .replace(/[^\p{L}\p{N}\s]+/gu, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) {
    return true;
  }

  if (normalized.length >= SEO_MIN_SUBSTANTIVE_CHARS) {
    return false;
  }

  if (
    /^(gm+|gn+|gmgm+|gngn+|good morning|good night|hello|hi+|hey+|yo+|test|ok|gmgn)(\s.*)?$/u.test(
      normalized
    )
  ) {
    return true;
  }

  return normalized.length < 12;
};

/**
 * Reject new sitemap posts that are not Hey, or that spoof Hey while
 * advertising Gallery Publisher. Existing postSlugs are never pruned.
 */
const isBlockedSitemapApp = (item) => {
  const address = item?.app?.address?.trim?.()?.toLowerCase?.() ?? "";
  const name = String(item?.app?.metadata?.name ?? "")
    .trim()
    .toLowerCase();

  return address !== NORMALIZED_HEY_APP || BLOCKED_SITEMAP_APP_NAMES.has(name);
};

const SITEMAP_ACCOUNTS_QUERY = `
  query SitemapAccounts($request: AccountsRequest!) {
    accounts(request: $request) {
      items {
        address
        owner
        createdAt
        metadata { name }
        username(request: { autoResolve: true }) {
          localName
        }
      }
      pageInfo {
        next
      }
    }
  }
`;

const SITEMAP_ACCOUNT_STATS_QUERY = `
  query SitemapAccountStats(
    $request: AccountStatsRequest!
    $account: AccountRequest!
  ) {
    account(request: $account) {
      username { localName }
      metadata { bio }
    }
    accountStats(request: $request) {
      feedStats {
        posts
        comments
        reposts
        quotes
      }
      graphFollowStats {
        followers
      }
    }
  }
`;

const SITEMAP_GROUP_QUERY = `
  query SitemapGroup($request: GroupRequest!) {
    group(request: $request) {
      address
    }
  }
`;

const SITEMAP_GROUPS_QUERY = `
  query SitemapGroups($request: GroupsRequest!) {
    groups(request: $request) {
      items {
        address
        timestamp
        feed { address }
        metadata {
          name
          description
        }
      }
      pageInfo {
        next
      }
    }
  }
`;

const SITEMAP_GROUP_LATEST_POST_QUERY = `
  query SitemapGroupLatestPost($request: PostsRequest!) {
    posts(request: $request) {
      items {
        ... on Post {
          timestamp
          isDeleted
        }
      }
    }
  }
`;

const siteUrl = (
  process.env.SITEMAP_SITE_URL ??
  process.env.VITE_SITE_URL ??
  "https://hey.xyz"
).replace(/\/$/, "");
const rawMaxUrls = process.env.SITEMAP_MAX_URLS?.trim();
const parsedMaxUrls = rawMaxUrls ? Number.parseInt(rawMaxUrls, 10) : null;
const maxUrls =
  parsedMaxUrls != null &&
  Number.isFinite(parsedMaxUrls) &&
  parsedMaxUrls > 0 &&
  rawMaxUrls?.toLowerCase() !== "unlimited"
    ? parsedMaxUrls
    : null;
const hasUrlLimit = maxUrls !== null;
const maxPages = process.env.SITEMAP_MAX_PAGES
  ? Number.parseInt(process.env.SITEMAP_MAX_PAGES, 10)
  : null;
const skipDynamic = process.env.SITEMAP_SKIP_DYNAMIC === "1";
const isFullSync =
  process.env.SITEMAP_FULL === "1" || process.argv.includes("--full");
const profilesOnly =
  process.env.SITEMAP_PROFILES_ONLY === "1" ||
  process.argv.includes("--profiles-only");
/** Re-open a previously "complete" accounts walk without wiping profilePaths. */
const resumeAccounts =
  process.env.SITEMAP_RESUME_ACCOUNTS === "1" ||
  process.argv.includes("--resume-accounts");
const pruneOnly = process.argv.includes("--prune");
const pruneReset = pruneOnly && process.argv.includes("--reset");
const resumeGroups = isFullSync || process.argv.includes("--groups-resume");
const ACCOUNT_STATS_CONCURRENCY = 4;

const escapeXml = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

const toAbsoluteUrl = (pathname) => {
  const normalizedPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${siteUrl}${normalizedPath}`;
};

const XML_DECLARATION = '<?xml version="1.0" encoding="UTF-8"?>';

const assertXmlDeclarationAtStart = (xml, label) => {
  if (!xml.startsWith(XML_DECLARATION)) {
    throw new Error(
      `${label} must start with the XML declaration (no leading whitespace)`
    );
  }
};

const MAX_MEDIA_POST_ENTRIES = 8000;
const MAX_VIDEO_ENTRIES = 4000;

const sanitizePublicMediaUrl = (raw) => {
  if (typeof raw !== "string") return null;
  let url = raw.trim();
  if (!url) return null;
  if (url.startsWith("ipfs://ipfs/")) {
    url = `https://gw.ipfs-lens.dev/ipfs/${url.slice(12)}`;
  } else if (url.startsWith("ipfs://")) {
    url = `https://gw.ipfs-lens.dev/ipfs/${url.slice(7)}`;
  } else if (url.startsWith("lens://")) {
    url = `https://api.grove.storage/${url.slice(7)}`;
  } else if (url.startsWith("ar://")) {
    url = `https://gateway.arweave.net/${url.slice(5)}`;
  }
  return /^https?:\/\//i.test(url) ? url : null;
};

const toUrlsetXml = (entries) => {
  const hasImages = entries.some(
    (entry) => typeof entry !== "string" && (entry.images?.length ?? 0) > 0
  );
  const hasVideos = entries.some(
    (entry) => typeof entry !== "string" && Boolean(entry.video)
  );
  const namespaces = ['xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'];
  if (hasImages) {
    namespaces.push(
      'xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'
    );
  }
  if (hasVideos) {
    namespaces.push(
      'xmlns:video="http://www.google.com/schemas/sitemap-video/1.1"'
    );
  }

  const body = entries
    .map((entry) => {
      const loc = typeof entry === "string" ? entry : entry.loc;
      const lastmod = typeof entry === "string" ? null : entry.lastmod;
      const lastmodTag = lastmod ? `<lastmod>${lastmod}</lastmod>` : "";
      const imageTags =
        typeof entry !== "string" && entry.images?.length
          ? entry.images
              .slice(0, 10)
              .map((img) => {
                const titleTag = img.title
                  ? `<image:title>${escapeXml(img.title)}</image:title>`
                  : "";
                return `<image:image><image:loc>${escapeXml(img.loc)}</image:loc>${titleTag}</image:image>`;
              })
              .join("")
          : "";
      const videoTag =
        typeof entry !== "string" && entry.video
          ? (() => {
              const v = entry.video;
              const dur =
                typeof v.duration === "number" && v.duration > 0
                  ? `<video:duration>${Math.round(v.duration)}</video:duration>`
                  : "";
              const pub = v.publicationDate
                ? `<video:publication_date>${escapeXml(v.publicationDate)}</video:publication_date>`
                : "";
              return `<video:video><video:thumbnail_loc>${escapeXml(v.thumbnailLoc)}</video:thumbnail_loc><video:title>${escapeXml(v.title)}</video:title><video:description>${escapeXml(v.description)}</video:description><video:content_loc>${escapeXml(v.contentLoc)}</video:content_loc>${dur}${pub}<video:family_friendly>yes</video:family_friendly></video:video>`;
            })()
          : "";

      return `  <url><loc>${escapeXml(loc)}</loc>${lastmodTag}${imageTags}${videoTag}</url>`;
    })
    .join("\n");

  const xml = [
    XML_DECLARATION,
    `<urlset ${namespaces.join(" ")}>`,
    body,
    "</urlset>"
  ].join("\n");

  assertXmlDeclarationAtStart(xml, "urlset sitemap");
  return xml;
};

const toSitemapIndexXml = (entries) => {
  const body = entries
    .map(({ loc, lastmod }) => {
      const lastmodTag = lastmod ? `<lastmod>${lastmod}</lastmod>` : "";

      return `  <sitemap><loc>${escapeXml(loc)}</loc>${lastmodTag}</sitemap>`;
    })
    .join("\n");

  const xml = [
    XML_DECLARATION,
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    body,
    "</sitemapindex>"
  ].join("\n");

  assertXmlDeclarationAtStart(xml, "sitemap index");
  return xml;
};

const chunkUrls = (urls, size = MAX_URLS_PER_FILE) => {
  const chunks = [];

  for (let index = 0; index < urls.length; index += size) {
    chunks.push(urls.slice(index, index + size));
  }

  return chunks;
};

const createEmptyState = () => ({
  accountsCursor: null,
  accountsSyncComplete: false,
  generatedAt: null,
  groupAddresses: [],
  groupsCursor: null,
  groupsSyncComplete: false,
  ignoredPostSlugs: [],
  lastFullSyncAt: null,
  postMedia: {},
  postSlugs: [],
  postsCatchUpIncomplete: false,
  postsCatchUpMinPages: 0,
  profileCreatedAts: {},
  profilePaths: [],
  pruneGroupCursor: null,
  pruneGroupsComplete: false,
  pruneProfileCursor: null,
  pruneProfilesComplete: false,
  videoMedia: {}
});

const stateFileExists = async () => {
  try {
    await access(STATE_PATH);
    return true;
  } catch {
    return false;
  }
};

const extractProfilePathFromUrl = (url) => {
  try {
    const { pathname } = new URL(url);
    if (pathname.startsWith("/u/") || pathname.startsWith("/account/")) {
      return pathname;
    }
  } catch {
    // ignore invalid urls from legacy state
  }

  return null;
};

const loadState = async () => {
  if (!(await stateFileExists())) {
    return createEmptyState();
  }

  const raw = await readFile(STATE_PATH, "utf8");
  const parsed = JSON.parse(raw);
  const profilePaths = new Set(
    Array.isArray(parsed.profilePaths) ? parsed.profilePaths : []
  );

  // Migrate legacy flat `urls` into profilePaths when needed.
  if (profilePaths.size === 0 && Array.isArray(parsed.urls)) {
    for (const url of parsed.urls) {
      const profilePath = extractProfilePathFromUrl(url);
      if (profilePath) {
        profilePaths.add(profilePath);
      }
    }
  }

  const hasAccountsSyncFields =
    Object.hasOwn(parsed, "accountsSyncComplete") ||
    Object.hasOwn(parsed, "accountsCursor") ||
    Object.hasOwn(parsed, "profilePaths");

  return {
    accountsCursor: parsed.accountsCursor ?? null,
    // Legacy flat `urls` states never walked accounts; force a full pass.
    accountsSyncComplete: hasAccountsSyncFields
      ? Boolean(parsed.accountsSyncComplete)
      : false,
    generatedAt: parsed.generatedAt ?? null,
    groupAddresses: Array.isArray(parsed.groupAddresses)
      ? parsed.groupAddresses
      : [],
    groupsCursor: parsed.groupsCursor ?? null,
    groupsSyncComplete: Object.hasOwn(parsed, "groupsSyncComplete")
      ? Boolean(parsed.groupsSyncComplete)
      : Array.isArray(parsed.groupAddresses) &&
        parsed.groupAddresses.length > 0,
    ignoredPostSlugs: Array.isArray(parsed.ignoredPostSlugs)
      ? parsed.ignoredPostSlugs
      : [],
    lastFullSyncAt: parsed.lastFullSyncAt ?? null,
    postMedia:
      parsed.postMedia && typeof parsed.postMedia === "object"
        ? parsed.postMedia
        : {},
    postSlugs: Array.isArray(parsed.postSlugs) ? parsed.postSlugs : [],
    postsCatchUpIncomplete: Boolean(parsed.postsCatchUpIncomplete),
    postsCatchUpMinPages: Number.parseInt(parsed.postsCatchUpMinPages, 10) || 0,
    profileCreatedAts:
      parsed.profileCreatedAts && typeof parsed.profileCreatedAts === "object"
        ? parsed.profileCreatedAts
        : {},
    profilePaths: [...profilePaths],
    pruneGroupCursor: parsed.pruneGroupCursor ?? null,
    pruneGroupsComplete: Boolean(parsed.pruneGroupsComplete),
    pruneProfileCursor: parsed.pruneProfileCursor ?? null,
    pruneProfilesComplete: Boolean(parsed.pruneProfilesComplete),
    videoMedia:
      parsed.videoMedia && typeof parsed.videoMedia === "object"
        ? parsed.videoMedia
        : {}
  };
};

const saveState = async (state) => {
  await mkdir(STATE_DIR, { recursive: true });

  const payload = {
    accountsCursor: state.accountsCursor,
    accountsSyncComplete: state.accountsSyncComplete,
    generatedAt: state.generatedAt,
    groupAddresses: [...state.groupAddresses].sort(),
    groupsCursor: state.groupsCursor,
    groupsSyncComplete: state.groupsSyncComplete,
    ignoredPostSlugs: [...state.ignoredPostSlugs].sort(),
    lastFullSyncAt: state.lastFullSyncAt,
    postMedia: state.postMedia ?? {},
    postSlugs: [...state.postSlugs].sort(),
    postsCatchUpIncomplete: Boolean(state.postsCatchUpIncomplete),
    postsCatchUpMinPages: state.postsCatchUpMinPages || 0,
    profileCreatedAts: state.profileCreatedAts,
    profilePaths: [...state.profilePaths].sort(),
    pruneGroupCursor: state.pruneGroupCursor,
    pruneGroupsComplete: Boolean(state.pruneGroupsComplete),
    pruneProfileCursor: state.pruneProfileCursor,
    pruneProfilesComplete: Boolean(state.pruneProfilesComplete),
    videoMedia: state.videoMedia ?? {}
  };

  // Write then rename: a run stopped mid-write must not leave a state file
  // that no longer parses (it happened: a valid object with a stale tail).
  stateWriteCounter += 1;
  const tempPath = `${STATE_PATH}.${process.pid}.${stateWriteCounter}.tmp`;
  await writeFile(tempPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  await rename(tempPath, STATE_PATH);
};

const stateToSets = (state) => ({
  accountsCursor: state.accountsCursor,
  accountsSyncComplete: state.accountsSyncComplete,
  groupAddresses: new Set(state.groupAddresses),
  groupsCursor: state.groupsCursor,
  groupsSyncComplete: state.groupsSyncComplete,
  ignoredPostSlugs: new Set(state.ignoredPostSlugs ?? []),
  postMedia: new Map(Object.entries(state.postMedia ?? {})),
  postSlugs: new Set(state.postSlugs),
  postsCatchUpIncomplete: Boolean(state.postsCatchUpIncomplete),
  postsCatchUpMinPages: state.postsCatchUpMinPages || 0,
  profileCreatedAts: new Map(Object.entries(state.profileCreatedAts ?? {})),
  profilePaths: new Set(state.profilePaths),
  pruneGroupCursor: state.pruneGroupCursor,
  pruneGroupsComplete: state.pruneGroupsComplete,
  pruneProfileCursor: state.pruneProfileCursor,
  pruneProfilesComplete: state.pruneProfilesComplete,
  videoMedia: new Map(Object.entries(state.videoMedia ?? {}))
});

const setsToState = (sets, lastFullSyncAt) => ({
  accountsCursor: sets.accountsCursor,
  accountsSyncComplete: sets.accountsSyncComplete,
  generatedAt: new Date().toISOString(),
  groupAddresses: [...sets.groupAddresses],
  groupsCursor: sets.groupsCursor ?? null,
  groupsSyncComplete: Boolean(sets.groupsSyncComplete),
  ignoredPostSlugs: [...(sets.ignoredPostSlugs ?? [])],
  lastFullSyncAt,
  postMedia: Object.fromEntries(
    [...(sets.postMedia ?? new Map()).entries()].slice(-MAX_MEDIA_POST_ENTRIES)
  ),
  postSlugs: [...sets.postSlugs],
  postsCatchUpIncomplete: Boolean(sets.postsCatchUpIncomplete),
  postsCatchUpMinPages: sets.postsCatchUpMinPages || 0,
  profileCreatedAts: Object.fromEntries(
    [...(sets.profileCreatedAts ?? new Map()).entries()].sort((left, right) =>
      left[0].localeCompare(right[0])
    )
  ),
  profilePaths: [...sets.profilePaths],
  pruneGroupCursor: sets.pruneGroupCursor ?? null,
  pruneGroupsComplete: Boolean(sets.pruneGroupsComplete),
  pruneProfileCursor: sets.pruneProfileCursor ?? null,
  pruneProfilesComplete: Boolean(sets.pruneProfilesComplete),
  videoMedia: Object.fromEntries(
    [...(sets.videoMedia ?? new Map()).entries()].slice(-MAX_VIDEO_ENTRIES)
  )
});

/** public/group-slugs.json (script/generateGroupSlugs.mjs) as address -> slug. */
const readGroupSlugsByAddress = () => {
  try {
    const registry = JSON.parse(
      readFileSync(path.join(ROOT_DIR, "public", "group-slugs.json"), "utf8")
    );
    return new Map(
      Object.entries(registry).map(([slug, address]) => [
        String(address).toLowerCase(),
        slug
      ])
    );
  } catch {
    return new Map();
  }
};

let stateWriteCounter = 0;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const GRAPHQL_MAX_ATTEMPTS = 6;

/**
 * Lens throttles a long walk (a full profile re-check is ~80k requests) with
 * 429s. Each one used to count as "could not check, keep the profile", so a
 * pass kept almost everything it was meant to look at. A throttle or outage is
 * now waited out (Retry-After, else exponential backoff) before giving up.
 */
const graphqlFetch = async (query, variables) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await graphqlFetchOnce(query, variables);
    } catch (error) {
      const status = error?.status ?? 0;
      const retryable = status === 429 || status >= 500 || status === 0;
      if (!retryable || attempt >= GRAPHQL_MAX_ATTEMPTS) {
        throw error;
      }
      const retryAfterMs = Number(error?.retryAfterSeconds) * 1000;
      await sleep(
        Number.isFinite(retryAfterMs) && retryAfterMs > 0
          ? Math.min(retryAfterMs, 60_000)
          : Math.min(1000 * 2 ** (attempt - 1), 30_000) + Math.random() * 500
      );
    }
  }
};

const graphqlFetchOnce = async (query, variables) => {
  const response = await fetch(LENS_API_URL, {
    body: JSON.stringify({ query, variables }),
    headers: {
      "Content-Type": "application/json",
      Origin: siteUrl,
      Referer: `${siteUrl}/`,
      "User-Agent":
        "Mozilla/5.0 (compatible; HeySitemap/1.0; +https://hey.xyz/)"
    },
    method: "POST"
  });

  if (!response.ok) {
    const error = new Error(
      `Lens GraphQL request failed with status ${response.status}`
    );
    error.status = response.status;
    error.retryAfterSeconds = response.headers.get("retry-after");
    throw error;
  }

  const payload = await response.json();

  if (payload.errors?.length) {
    throw new Error(payload.errors.map((error) => error.message).join("; "));
  }

  return payload.data;
};

const isDeletedAccount = (account) => {
  const owner = account?.owner?.trim?.() ?? account?.owner;
  return (
    typeof owner === "string" &&
    owner.toLowerCase() === ZERO_ADDRESS.toLowerCase()
  );
};

const profilePathFromAccount = (account) => {
  if (!account || isDeletedAccount(account)) {
    return null;
  }

  const localName = account?.username?.localName?.trim();

  if (localName) {
    return `/u/${encodeURIComponent(localName)}`;
  }

  const address = account?.address?.trim();

  if (address) {
    return `/account/${address}`;
  }

  return null;
};

const totalTrackedUrls = (sets) =>
  STATIC_PATHS.length + sets.profilePaths.size + sets.groupAddresses.size;

const reachedUrlLimit = (sets) =>
  hasUrlLimit && totalTrackedUrls(sets) >= maxUrls;

const mapPool = async (items, concurrency, mapper) => {
  const results = new Array(items.length);
  let nextIndex = 0;

  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    async () => {
      while (nextIndex < items.length) {
        const index = nextIndex;
        nextIndex += 1;
        results[index] = await mapper(items[index], index);
      }
    }
  );

  await Promise.all(workers);
  return results;
};

const fetchAccountIndexStats = async (address) => {
  const data = await graphqlFetch(SITEMAP_ACCOUNT_STATS_QUERY, {
    account: { address },
    request: { account: address }
  });
  const feed = data.accountStats?.feedStats ?? {};
  const followers = data.accountStats?.graphFollowStats?.followers;
  const counts = [feed.posts, feed.comments, feed.reposts, feed.quotes];

  if (
    counts.some((value) => typeof value !== "number") ||
    typeof followers !== "number"
  ) {
    return null;
  }

  return {
    bio: data.account?.metadata?.bio ?? "",
    feedActions: counts.reduce((sum, value) => sum + value, 0),
    followers,
    localName: data.account?.username?.localName ?? "",
    originalPosts: feed.posts + feed.quotes
  };
};

const rememberProfileCreatedAt = (sets, profilePath, createdAt) => {
  const day = createdAtDay(createdAt);

  if (day) {
    sets.profileCreatedAts.set(profilePath, day);
  }
};

/**
 * Alphabetical walk: keep an account only when it is old enough and not
 * low-engagement. Existing paths are not removed here.
 */
const tryAddActiveAccountProfile = async (account, sets) => {
  const profilePath = profilePathFromAccount(account);

  if (
    !profilePath ||
    sets.profilePaths.has(profilePath) ||
    isHiddenProfilePath(profilePath) ||
    accountIsGone(account) ||
    accountIsNew(account?.createdAt)
  ) {
    return { added: false, skippedInactive: accountIsNew(account?.createdAt) };
  }

  const address = account?.address?.trim?.();

  if (!address) {
    return { added: false, skippedInactive: false };
  }

  let stats = null;

  try {
    stats = await fetchAccountIndexStats(address);
  } catch {
    stats = null;
  }

  if (!profileQualifiesForSitemap(account?.createdAt, stats)) {
    return { added: false, skippedInactive: true };
  }

  sets.profilePaths.add(profilePath);
  rememberProfileCreatedAt(sets, profilePath, account?.createdAt);
  return { added: true, skippedInactive: false };
};

const queueProfileAuthor = (author, sets, queue) => {
  const profilePath = profilePathFromAccount(author);

  if (
    !profilePath ||
    sets.profilePaths.has(profilePath) ||
    isHiddenProfilePath(profilePath) ||
    accountIsGone(author) ||
    accountIsNew(author?.createdAt)
  ) {
    return;
  }

  queue.set(profilePath, author);
};

const commitQueuedProfiles = async (queue, sets) => {
  let added = 0;

  await mapPool(
    [...queue.entries()],
    ACCOUNT_STATS_CONCURRENCY,
    async ([profilePath, author]) => {
      if (sets.profilePaths.has(profilePath)) {
        return;
      }

      const address = author?.address?.trim?.();
      let stats = null;

      if (address) {
        try {
          stats = await fetchAccountIndexStats(address);
        } catch {
          stats = null;
        }
      }

      if (!profileQualifiesForSitemap(author?.createdAt, stats)) {
        return;
      }

      sets.profilePaths.add(profilePath);
      rememberProfileCreatedAt(sets, profilePath, author?.createdAt);
      added += 1;
    }
  );

  return added;
};

/**
 * Posts whose author is a deleted account (skipped on merge).
 * Reset each run. Historically added slugs are only dropped on `--full` /
 * SITEMAP_FULL=1 (append-only state otherwise).
 */
let skippedOrphanAuthorPosts = 0;
let skippedThinPosts = 0;
let skippedBlockedAppPosts = 0;

const recordPostMedia = (item, sets) => {
  const slug = item?.slug;
  const meta = item?.metadata;
  if (!slug || !meta) return;

  // Never list comments, posts from brand-new accounts, or automated handles
  // that post.php will mark noindex.
  if (
    item.commentOn?.id ||
    accountIsNew(item.author?.createdAt) ||
    usernameLooksAutomated(item.author?.username?.localName)
  ) {
    sets.postMedia.delete(slug);
    sets.videoMedia.delete(slug);
    return;
  }

  const engagement = postEngagementScore(item);
  const plain = stripMarkdownLite(meta.content ?? "").slice(0, 140);
  const authorName = String(
    item?.author?.metadata?.name ?? item?.author?.username?.localName ?? ""
  ).trim();
  const titleBase =
    (typeof meta.title === "string" && meta.title.trim()) ||
    plain ||
    (authorName ? `Post by ${authorName}` : "Post on Hey");
  const lastmod =
    typeof item.timestamp === "string" && item.timestamp.length >= 10
      ? item.timestamp.slice(0, 10)
      : null;

  const images = [];
  const seenImg = new Set();
  const pushImg = (rawUrl, altTag) => {
    const loc = sanitizePublicMediaUrl(rawUrl);
    if (!loc || seenImg.has(loc)) return;
    seenImg.add(loc);
    const title =
      (typeof altTag === "string" && altTag.trim()) || titleBase.slice(0, 100);
    images.push({ loc, title });
  };

  if (meta.image?.item) {
    pushImg(meta.image.item, meta.image.altTag);
  }
  if (Array.isArray(meta.attachments)) {
    for (const att of meta.attachments) {
      if (att?.item) pushImg(att.item, att.altTag);
    }
  }

  const isSubstantiveOriginal =
    images.length > 0 || plain.length >= SEO_MIN_SUBSTANTIVE_CHARS;
  if (isSubstantiveOriginal && engagement >= SITEMAP_POST_MIN_ENGAGEMENT) {
    sets.postMedia.set(slug, {
      ...(images.length > 0 ? { images } : {}),
      ...(lastmod ? { lastmod } : {})
    });
  }

  const videoUrl = sanitizePublicMediaUrl(meta.video?.item);
  const coverUrl = sanitizePublicMediaUrl(meta.video?.cover);
  if (videoUrl && coverUrl && engagement >= SITEMAP_POST_MIN_ENGAGEMENT) {
    sets.videoMedia.set(slug, {
      contentLoc: videoUrl,
      description: plain || titleBase,
      ...(typeof meta.video?.duration === "number" && meta.video.duration > 0
        ? { duration: Math.round(meta.video.duration) }
        : {}),
      ...(typeof item.timestamp === "string"
        ? { publicationDate: item.timestamp }
        : {}),
      thumbnailLoc: coverUrl,
      title: titleBase.slice(0, 100)
    });
  }
};

const mergePostItem = (item, sets, queue) => {
  if (item?.isDeleted || !item?.slug) {
    queueProfileAuthor(item?.author, sets, queue);
    return { addedPost: false };
  }

  // Keep historical slugs even if they would fail the new app / thin gates.
  if (sets.postSlugs.has(item.slug)) {
    recordPostMedia(item, sets);
    queueProfileAuthor(item?.author, sets, queue);
    return { addedPost: false };
  }

  // Drop orphan posts from deleted authors (cheap gate; no metadata fetch).
  if (isDeletedAccount(item.author)) {
    skippedOrphanAuthorPosts += 1;
    sets.ignoredPostSlugs.add(item.slug);
    return { addedPost: false };
  }

  if (isBlockedSitemapApp(item)) {
    skippedBlockedAppPosts += 1;
    sets.ignoredPostSlugs.add(item.slug);
    queueProfileAuthor(item?.author, sets, queue);
    return { addedPost: false };
  }

  if (isThinSitemapPost(item)) {
    skippedThinPosts += 1;
    sets.ignoredPostSlugs.add(item.slug);
    queueProfileAuthor(item?.author, sets, queue);
    return { addedPost: false };
  }

  sets.postSlugs.add(item.slug);
  sets.ignoredPostSlugs.delete(item.slug);
  recordPostMedia(item, sets);
  queueProfileAuthor(item?.author, sets, queue);

  return { addedPost: true };
};

const buildCategoryUrls = (sets) => {
  const staticUrls = STATIC_PATHS.map((pathname) => {
    const slug = pathname === "/" ? "home" : pathname.replace(/^\//, "");
    const cardPath = path.join(
      ROOT_DIR,
      "public",
      "og",
      "cards",
      `${slug}.png`
    );
    let hasCard = false;
    try {
      readFileSync(cardPath);
      hasCard = true;
    } catch {
      hasCard = false;
    }
    return {
      ...(hasCard
        ? {
            images: [
              {
                loc: toAbsoluteUrl(`/og/cards/${slug}.png`),
                title: `Hey — ${slug}`
              }
            ]
          }
        : {}),
      loc: toAbsoluteUrl(pathname)
    };
  });
  const profileUrls = [...sets.profilePaths]
    .filter((pathname) => !isHiddenProfilePath(pathname))
    .sort()
    .map((pathname) => ({
      lastmod: sets.profileCreatedAts.get(pathname) || null,
      loc: toAbsoluteUrl(pathname)
    }));
  // Communities with a readable slug are listed at it (`/g/crypto`); their
  // address URL redirects there, and a sitemap should only name final URLs.
  const groupSlugByAddress = readGroupSlugsByAddress();
  const groupUrls = [...sets.groupAddresses].sort().map((address) => ({
    loc: toAbsoluteUrl(
      `/g/${groupSlugByAddress.get(address.toLowerCase()) ?? address}`
    )
  }));
  const postUrls = [...(sets.postMedia ?? new Map()).entries()].map(
    ([slug, info]) => ({
      ...(info?.images?.length ? { images: info.images } : {}),
      lastmod: info?.lastmod || null,
      loc: toAbsoluteUrl(`/posts/${slug}`)
    })
  );
  const videoUrls = [...(sets.videoMedia ?? new Map()).entries()].map(
    ([slug, video]) => ({
      lastmod:
        typeof video.publicationDate === "string"
          ? video.publicationDate.slice(0, 10)
          : null,
      loc: toAbsoluteUrl(`/posts/${slug}`),
      video
    })
  );

  if (!hasUrlLimit) {
    return {
      groups: groupUrls,
      posts: postUrls,
      profiles: profileUrls,
      static: staticUrls,
      videos: videoUrls
    };
  }

  // Soft-cap by category priority: static → profiles → groups → posts → videos.
  let remaining = maxUrls;
  const take = (urls) => {
    if (remaining <= 0) {
      return [];
    }

    const sliced = urls.slice(0, remaining);
    remaining -= sliced.length;
    return sliced;
  };

  const staticCapped = take(staticUrls);
  const profilesCapped = take(profileUrls);
  const groupsCapped = take(groupUrls);
  const postsCapped = take(postUrls);
  const videosCapped = take(videoUrls);

  return {
    groups: groupsCapped,
    posts: postsCapped,
    profiles: profilesCapped,
    static: staticCapped,
    videos: videosCapped
  };
};

/** Category key → public index filename + leaf basename prefix. */
const CATEGORY_SITEMAP_CONFIG = [
  {
    indexName: "sitemap-static.xml",
    key: "static",
    leafPrefix: "static"
  },
  {
    indexName: "sitemap-profile.xml",
    key: "profiles",
    leafPrefix: "profiles"
  },
  {
    indexName: "sitemap-group.xml",
    key: "groups",
    leafPrefix: "groups"
  },
  {
    indexName: "sitemap-post.xml",
    key: "posts",
    leafPrefix: "posts"
  },
  {
    indexName: "sitemap-video.xml",
    key: "videos",
    leafPrefix: "videos"
  }
];

const isGeneratedSitemapFilename = (name) =>
  name === "sitemap.xml" ||
  /^sitemap-\d+\.xml$/.test(name) ||
  /^sitemap-index-\d+\.xml$/.test(name) ||
  /^sitemap-(static|posts|post|videos|video|profiles|groups|profile|group)(-\d+)?\.xml$/.test(
    name
  );

const isSitemapStagingDirName = (name) => name.startsWith(".sitemap-staging-");

const removeStaleSitemapStagingDirs = async () => {
  try {
    const entries = await readdir(DIST_DIR, { withFileTypes: true });
    await Promise.all(
      entries
        .filter(
          (entry) => entry.isDirectory() && isSitemapStagingDirName(entry.name)
        )
        .map((entry) =>
          rm(path.join(DIST_DIR, entry.name), { force: true, recursive: true })
        )
    );
  } catch (error) {
    if (error?.code !== "ENOENT") {
      throw error;
    }
  }
};

const writeCategorySitemapFiles = async (
  leafPrefix,
  urls,
  destDir = DIST_DIR
) => {
  if (urls.length === 0) {
    return [];
  }

  const chunks = chunkUrls(urls);
  const filenames = [];

  for (let index = 0; index < chunks.length; index += 1) {
    const filename = `sitemap-${leafPrefix}-${index + 1}.xml`;
    const outputPath = path.join(destDir, filename);

    await writeFile(outputPath, toUrlsetXml(chunks[index]), "utf8");

    filenames.push(filename);
    console.log(`  → wrote ${filename} (${chunks[index].length} URLs)`);
  }

  return filenames;
};

const writeAllSitemaps = async (sets) => {
  await mkdir(DIST_DIR, { recursive: true });
  await removeStaleSitemapStagingDirs();

  const stagingDir = path.join(DIST_DIR, `.sitemap-staging-${process.pid}`);
  await mkdir(stagingDir, { recursive: true });

  try {
    const categories = buildCategoryUrls(sets);
    let leafFileCount = 0;
    let indexFileCount = 0;
    const writtenNames = [];

    for (const { key, indexName, leafPrefix } of CATEGORY_SITEMAP_CONFIG) {
      const filenames = await writeCategorySitemapFiles(
        leafPrefix,
        categories[key],
        stagingDir
      );

      if (filenames.length === 0) {
        continue;
      }

      const indexEntries = filenames.map((filename) => ({
        loc: toAbsoluteUrl(`/${filename}`)
      }));

      await writeFile(
        path.join(stagingDir, indexName),
        toSitemapIndexXml(indexEntries),
        "utf8"
      );
      writtenNames.push(...filenames, indexName);
      leafFileCount += filenames.length;
      indexFileCount += 1;
      console.log(
        `  → wrote ${indexName} (index, ${filenames.length} child sitemap(s))`
      );
    }

    if (indexFileCount === 0) {
      return {
        fileCount: 0,
        indexFileCount: 0,
        leafFileCount: 0,
        totalUrls: 0
      };
    }

    for (const name of writtenNames) {
      await rename(path.join(stagingDir, name), path.join(DIST_DIR, name));
    }

    const existing = await readdir(DIST_DIR);
    const keep = new Set(writtenNames);

    await Promise.all(
      existing
        .filter((name) => isGeneratedSitemapFilename(name) && !keep.has(name))
        .map((name) => unlink(path.join(DIST_DIR, name)))
    );

    const totalUrls =
      categories.static.length +
      categories.profiles.length +
      categories.groups.length +
      categories.posts.length +
      categories.videos.length;

    return {
      fileCount: leafFileCount + indexFileCount,
      indexFileCount,
      leafFileCount,
      totalUrls
    };
  } finally {
    await rm(stagingDir, { force: true, recursive: true });
  }
};

const createCheckpoint = (sets, lastFullSyncAt) => {
  const categories = buildCategoryUrls(sets);

  return {
    categories,
    state: setsToState(sets, lastFullSyncAt),
    totalUrls:
      categories.static.length +
      categories.profiles.length +
      categories.groups.length
  };
};

let checkpointContext = null;
let isShuttingDown = false;

const persistCheckpoint = async (
  sets,
  { finalize = false, label = "", writeFiles = true } = {}
) => {
  if (!checkpointContext) {
    return null;
  }

  const { categories, state, totalUrls } = createCheckpoint(
    sets,
    finalize
      ? checkpointContext.lastFullSyncAt
      : checkpointContext.pendingFullSyncAt
  );

  await saveState(state);

  const prefix = label ? `[${label}] ` : "";
  console.log(
    `${prefix}checkpoint: ${totalUrls.toLocaleString()} URLs → ${state.profilePaths.length.toLocaleString()} profiles, ${state.groupAddresses.length.toLocaleString()} groups`
  );

  if (!writeFiles) {
    return { categories, totalUrls };
  }

  const { fileCount, indexFileCount, leafFileCount } =
    await writeAllSitemaps(sets);

  if (fileCount > 0) {
    console.log(
      `${prefix}sitemap → ${fileCount} file(s) in dist/ (${indexFileCount} category index(es), ${leafFileCount} leaf sitemap(s))`
    );
  }

  return { categories, totalUrls };
};

const fetchPostsIntoState = async (sets) => {
  let cursor;
  let page = 0;
  let newPostSlugs = 0;
  let newProfiles = 0;
  const catchUpMinPages = Math.max(
    Number.parseInt(process.env.SITEMAP_POSTS_CATCH_UP_MIN_PAGES ?? "", 10) ||
      0,
    sets.postsCatchUpMinPages || 0
  );
  const catchUp =
    process.env.SITEMAP_POSTS_CATCH_UP === "1" ||
    Boolean(sets.postsCatchUpIncomplete) ||
    catchUpMinPages > 0;

  if (catchUp) {
    console.log(
      `Posts: catch-up walk (continue past the newest-known prefix; min ${catchUpMinPages || 1} page(s)).`
    );
  }

  // Lens PostsRequest has no orderBy; the API returns newest-first by default
  // (same effect as GroupsOrderBy.LATEST_FIRST for incremental discovery).

  while (true) {
    if (maxPages !== null && page >= maxPages) {
      sets.postsCatchUpIncomplete = true;
      sets.postsCatchUpMinPages = page;
      console.log(
        `Posts: paused after ${page} page(s); catch-up will resume on the next run.`
      );
      break;
    }

    if (reachedUrlLimit(sets)) {
      sets.postsCatchUpIncomplete = true;
      sets.postsCatchUpMinPages = page;
      console.log(`Posts: reached URL limit (${maxUrls.toLocaleString()}).`);
      break;
    }

    page += 1;
    console.log(`Posts page ${page}: fetching...`);

    const startedAt = Date.now();
    const data = await graphqlFetch(SITEMAP_POSTS_QUERY, {
      request: {
        cursor,
        filter: {
          apps: [HEY_APP],
          postTypes: ["ROOT", "REPOST", "QUOTE"]
        },
        pageSize: PAGE_SIZE
      }
    });

    const items = data.posts?.items ?? [];
    let newSlugsOnPage = 0;
    let unknownSlugsOnPage = 0;
    const pendingProfiles = new Map();

    for (const item of items) {
      const slug = item?.slug;
      const alreadyTracked =
        Boolean(slug) &&
        (sets.postSlugs.has(slug) || sets.ignoredPostSlugs.has(slug));

      if (slug && !alreadyTracked) {
        unknownSlugsOnPage += 1;
      }

      const { addedPost } = mergePostItem(item, sets, pendingProfiles);

      if (addedPost) {
        newSlugsOnPage += 1;
      }

      if (reachedUrlLimit(sets)) {
        break;
      }
    }

    newProfiles += await commitQueuedProfiles(pendingProfiles, sets);

    newPostSlugs += newSlugsOnPage;

    console.log(
      `Posts page ${page}: +${newSlugsOnPage} slugs (${unknownSlugsOnPage} unseen) in ${Date.now() - startedAt}ms → ${totalTrackedUrls(sets).toLocaleString()} URLs total`
    );

    await persistCheckpoint(sets, {
      label: `posts p${page}`,
      writeFiles: false
    });

    // Newest-first: a fully known page is the frontier — unless we are catching
    // up after a paused run, in which case skip the known prefix until unseen
    // slugs appear, then stop at the next fully known page (the old index).
    if (
      !isFullSync &&
      items.length > 0 &&
      unknownSlugsOnPage === 0 &&
      sets.postSlugs.size > 0 &&
      page > catchUpMinPages
    ) {
      sets.postsCatchUpIncomplete = false;
      sets.postsCatchUpMinPages = 0;
      console.log(
        `Posts: stopping incremental fetch after page ${page} (no unseen slugs; newest-first frontier reached).`
      );
      break;
    }

    cursor = data.posts?.pageInfo?.next;

    if (!cursor || items.length === 0) {
      sets.postsCatchUpIncomplete = false;
      sets.postsCatchUpMinPages = 0;
      console.log(`Posts: finished after page ${page}.`);
      break;
    }
  }

  return { newPostSlugs, newProfiles };
};

const fetchAccountsIntoState = async (sets) => {
  if (isFullSync) {
    // Restart alphabetical walk; never prune existing profilePaths.
    sets.accountsCursor = null;
    sets.accountsSyncComplete = false;
    console.log(
      "Profiles: full accounts walk from the start (existing profilePaths kept)."
    );
  } else if (resumeAccounts) {
    // Continue on top of state. Cursor may be null after a prior false "complete".
    sets.accountsSyncComplete = false;
    console.log(
      "Profiles: resuming accounts walk on top of existing profilePaths (no prune)."
    );
  } else if (sets.accountsSyncComplete) {
    console.log(
      "Profiles: accounts sync already complete; pass --resume-accounts to continue without pruning."
    );
    return 0;
  } else if (!profilesOnly) {
    // Alphabetical walk is incomplete in state (~48k+ remaining) and would
    // hang `pnpm build`. Incremental sitemap still adds post authors.
    console.log(
      "Profiles: skipping alphabetical accounts walk on incremental sitemap (new profiles still come from post authors). Continue with: pnpm sitemap:profiles"
    );
    return 0;
  }

  let cursor = sets.accountsCursor;
  let page = 0;
  let newProfiles = 0;
  let skippedInactive = 0;

  while (true) {
    if (maxPages !== null && page >= maxPages) {
      sets.accountsCursor = cursor ?? null;
      sets.accountsSyncComplete = false;
      console.log(
        `Profiles: paused after ${page} page(s); resume cursor saved.`
      );
      break;
    }

    if (reachedUrlLimit(sets)) {
      sets.accountsCursor = cursor ?? null;
      sets.accountsSyncComplete = false;
      console.log(`Profiles: reached URL limit (${maxUrls.toLocaleString()}).`);
      break;
    }

    page += 1;
    console.log(
      `Profiles page ${page}: fetching${cursor ? " (resumed)" : ""}...`
    );

    const startedAt = Date.now();
    const data = await graphqlFetch(SITEMAP_ACCOUNTS_QUERY, {
      request: {
        cursor,
        orderBy: "ALPHABETICAL",
        pageSize: PAGE_SIZE
      }
    });

    const items = data.accounts?.items ?? [];
    let newProfilesOnPage = 0;
    let skippedInactiveOnPage = 0;

    // Only stats-check accounts that are not already in the sitemap.
    const candidates = items.filter((item) => {
      const profilePath = profilePathFromAccount(item);
      return Boolean(profilePath) && !sets.profilePaths.has(profilePath);
    });

    const outcomes = await mapPool(
      candidates,
      ACCOUNT_STATS_CONCURRENCY,
      async (item) => tryAddActiveAccountProfile(item, sets)
    );

    for (const outcome of outcomes) {
      if (outcome.added) {
        newProfilesOnPage += 1;
        newProfiles += 1;
      }

      if (outcome.skippedInactive) {
        skippedInactiveOnPage += 1;
        skippedInactive += 1;
      }

      if (reachedUrlLimit(sets)) {
        break;
      }
    }

    cursor = data.accounts?.pageInfo?.next ?? null;
    sets.accountsCursor = cursor;
    // Keep incomplete while a cursor remains so the next run continues.
    sets.accountsSyncComplete = false;

    console.log(
      `Profiles page ${page}: +${newProfilesOnPage} profiles, skipped ${skippedInactiveOnPage} inactive in ${Date.now() - startedAt}ms → ${sets.profilePaths.size.toLocaleString()} profiles total`
    );

    await persistCheckpoint(sets, {
      label: `profiles p${page}`,
      writeFiles: false
    });

    if (!cursor || items.length === 0) {
      sets.accountsCursor = null;
      sets.accountsSyncComplete = true;
      console.log(
        `Profiles: finished after page ${page} (+${newProfiles.toLocaleString()} new, skipped ${skippedInactive.toLocaleString()} inactive).`
      );
      break;
    }
  }

  return newProfiles;
};

const fetchGroupsIntoState = async (sets) => {
  const continueHistorical = resumeGroups && !sets.groupsSyncComplete;
  const discoveringLatest = !continueHistorical;
  let cursor = continueHistorical
    ? (sets.groupsCursor ?? undefined)
    : undefined;
  let page = 0;
  let newGroups = 0;

  if (!sets.groupsSyncComplete && !resumeGroups) {
    console.log(
      "Groups: historical walk is incomplete. This run only checks the latest page. Continue with: node script/generateSitemap.mjs --groups-resume"
    );
  }

  while (true) {
    if (maxPages !== null && page >= maxPages) {
      break;
    }

    if (reachedUrlLimit(sets)) {
      console.log(`Groups: reached URL limit (${maxUrls.toLocaleString()}).`);
      break;
    }

    page += 1;
    console.log(
      `Groups page ${page}: fetching${cursor ? " (resumed)" : ""}...`
    );

    const startedAt = Date.now();
    const data = await graphqlFetch(SITEMAP_GROUPS_QUERY, {
      request: {
        cursor,
        filter: {},
        orderBy: "LATEST_FIRST",
        pageSize: PAGE_SIZE
      }
    });

    const items = data.groups?.items ?? [];
    let newGroupsOnPage = 0;

    for (const item of items) {
      const address = item?.address?.trim();

      if (!address) {
        continue;
      }

      const description = String(item?.metadata?.description ?? "").trim();
      if (SITEMAP_GROUP_REQUIRE_DESCRIPTION && description === "") {
        continue;
      }

      const feedAddress = item?.feed?.address?.trim();
      if (!feedAddress) {
        continue;
      }

      if (!sets.groupAddresses.has(address)) {
        try {
          const latestRes = await graphqlFetch(
            SITEMAP_GROUP_LATEST_POST_QUERY,
            {
              request: {
                filter: {
                  apps: [HEY_APP],
                  feeds: [{ feed: feedAddress }],
                  postTypes: ["ROOT", "QUOTE"]
                },
                pageSize: "TEN"
              }
            }
          );
          const livePosts = (latestRes.posts?.items ?? []).filter(
            (p) => p && !p.isDeleted
          );
          if (livePosts.length === 0) {
            continue;
          }
        } catch {
          continue;
        }
        newGroupsOnPage += 1;
        sets.groupAddresses.add(address);
        newGroups += 1;
      }

      if (reachedUrlLimit(sets)) {
        break;
      }
    }

    console.log(
      `Groups page ${page}: +${newGroupsOnPage} groups in ${Date.now() - startedAt}ms → ${sets.groupAddresses.size.toLocaleString()} groups total`
    );

    cursor = data.groups?.pageInfo?.next ?? null;

    if (continueHistorical) {
      sets.groupsCursor = cursor;
      sets.groupsSyncComplete = !cursor;
    }

    await persistCheckpoint(sets, {
      label: `groups p${page}`,
      writeFiles: false
    });

    if (
      discoveringLatest &&
      items.length > 0 &&
      newGroupsOnPage === 0 &&
      sets.groupAddresses.size > 0
    ) {
      console.log(
        `Groups: stopping incremental fetch after page ${page} (no new groups).`
      );
      break;
    }

    if (!cursor || items.length === 0) {
      if (continueHistorical) {
        sets.groupsCursor = null;
        sets.groupsSyncComplete = true;
      }
      console.log(`Groups: finished after page ${page}.`);
      break;
    }
  }

  return newGroups;
};

const pathsAfterCursor = (values, cursor) => {
  const sorted = [...values].sort();

  if (!cursor) {
    return sorted;
  }

  return sorted.filter((value) => value > cursor);
};

const accountRequestFromProfilePath = (pathname) => {
  if (pathname.startsWith("/u/")) {
    const localName = decodeURIComponent(pathname.slice(3));

    return localName ? { username: { localName } } : null;
  }

  if (pathname.startsWith("/account/")) {
    const address = pathname.slice("/account/".length);

    return /^0x[a-fA-F0-9]{40}$/.test(address) ? { address } : null;
  }

  return null;
};

/**
 * Whether each of up to ten listed profiles still passes the index rule, in two
 * requests instead of twenty: first their accounts (a missing one is simply
 * null), then the stats of the ones that exist, by address. Asking stats for
 * an account that no longer exists fails the whole query, which is why the two
 * are not mixed. Lens throttles by request and allows ten aliases per query.
 *
 * @param {string[]} paths
 * @returns {Promise<Map<string, {drop: boolean, createdAt?: string | null}>>}
 */
const inspectProfileBatch = async (paths) => {
  const decisions = new Map();
  const entries = [];

  for (const pathname of paths) {
    const request = accountRequestFromProfilePath(pathname);
    if (request) {
      entries.push({ pathname, request });
    } else {
      decisions.set(pathname, { drop: true });
    }
  }

  if (entries.length === 0) {
    return decisions;
  }

  const keepAll = (error) => {
    console.warn(`Prune batch kept after request failure: ${error.message}`);
    for (const entry of entries) {
      if (!decisions.has(entry.pathname)) {
        decisions.set(entry.pathname, { drop: false });
      }
    }
    return decisions;
  };

  let accounts;
  try {
    accounts = await graphqlFetch(
      `query PruneAccounts(${entries.map((_, index) => `$r${index}: AccountRequest!`).join(", ")}) { ${entries
        .map(
          (_, index) =>
            `a${index}: account(request: $r${index}) { address owner createdAt metadata { name bio } username(request: { autoResolve: true }) { localName } }`
        )
        .join(" ")} }`,
      Object.fromEntries(
        entries.map((entry, index) => [`r${index}`, entry.request])
      )
    );
  } catch (error) {
    return keepAll(error);
  }

  const live = [];
  entries.forEach((entry, index) => {
    const account = accounts[`a${index}`];
    if (
      !account ||
      isDeletedAccount(account) ||
      accountIsGone(account) ||
      accountIsNew(account.createdAt)
    ) {
      decisions.set(entry.pathname, { drop: true });
      return;
    }
    live.push({ account, pathname: entry.pathname });
  });

  if (live.length === 0) {
    return decisions;
  }

  let statsData = null;
  try {
    statsData = await graphqlFetch(
      `query PruneStats(${live.map((_, index) => `$s${index}: AccountStatsRequest!`).join(", ")}) { ${live
        .map(
          (_, index) =>
            `s${index}: accountStats(request: $s${index}) { feedStats { posts comments reposts quotes } graphFollowStats { followers } }`
        )
        .join(" ")} }`,
      Object.fromEntries(
        live.map(({ account }, index) => [
          `s${index}`,
          { account: account.address }
        ])
      )
    );
  } catch (error) {
    if (error?.status) {
      return keepAll(error);
    }
    statsData = null;
  }

  live.forEach(({ account, pathname }, index) => {
    const statsEntry = statsData?.[`s${index}`];
    const feed = statsEntry?.feedStats ?? {};
    const followers = statsEntry?.graphFollowStats?.followers;
    const counts = [feed.posts, feed.comments, feed.reposts, feed.quotes];
    // Unknown stats never drop a profile (shouldNoindexAccount treats null so).
    const stats =
      counts.every((value) => typeof value === "number") &&
      typeof followers === "number"
        ? {
            bio: account.metadata?.bio ?? "",
            feedActions: counts.reduce((sum, value) => sum + value, 0),
            followers,
            localName: account.username?.localName ?? "",
            originalPosts: feed.posts + feed.quotes
          }
        : null;

    decisions.set(
      pathname,
      shouldNoindexAccount(account.createdAt, stats)
        ? { drop: true }
        : { createdAt: createdAtDay(account.createdAt), drop: false }
    );
  });

  return decisions;
};

/** Pages of 25 profiles checked at once during a prune pass. */
const PRUNE_PARALLEL_PAGES = 4;
/** Lens answers at most 10 top-level aliases per query. */
const PRUNE_PROFILES_PER_QUERY = 10;

const inspectGroupAddress = async (address) => {
  try {
    const data = await graphqlFetch(SITEMAP_GROUP_QUERY, {
      request: { group: address }
    });

    return { drop: !data.group?.address };
  } catch (error) {
    console.warn(
      `Prune group kept after request failure ${address}: ${error.message}`
    );
    return { drop: false };
  }
};

/**
 * Profiles a normal sitemap run re-checks against today's index rule. The list
 * is walked in a loop, a slice per run, so an account that stops qualifying
 * (or a stricter rule) leaves the sitemap within a few runs instead of never:
 * the one-off prune this used to be stopped part way and left ~half the
 * listed profiles answering noindex.
 */
const PROFILE_RECHECK_PER_RUN =
  Number.parseInt(process.env.SITEMAP_PROFILE_RECHECK ?? "", 10) || 3000;

const pruneProfilesIntoState = async (
  sets,
  { limit = Number.POSITIVE_INFINITY } = {}
) => {
  if (pruneReset) {
    sets.pruneProfileCursor = null;
    sets.pruneProfilesComplete = false;
  }

  // A finished pass starts the next one: the check never stops for good.
  if (sets.pruneProfilesComplete) {
    sets.pruneProfileCursor = null;
    sets.pruneProfilesComplete = false;
  }

  const paths = pathsAfterCursor(sets.profilePaths, sets.pruneProfileCursor);
  let dropped = 0;
  let page = 0;
  let checked = 0;

  const step = 25 * PRUNE_PARALLEL_PAGES;
  for (let index = 0; index < paths.length; index += step) {
    if (maxPages !== null && page >= maxPages) {
      console.log("Prune profiles: paused. Resume with: pnpm sitemap:prune");
      return dropped;
    }

    if (checked >= limit) {
      console.log(
        `Prune profiles: re-checked ${checked.toLocaleString()} this run, dropped ${dropped.toLocaleString()}; continues next run.`
      );
      return dropped;
    }

    page += 1;
    const batch = paths.slice(index, index + step);
    checked += batch.length;
    const pages = [];
    for (let offset = 0; offset < batch.length; offset += 25) {
      pages.push(batch.slice(offset, offset + 25));
    }
    const queries = [];
    for (const pagePaths of pages) {
      for (
        let offset = 0;
        offset < pagePaths.length;
        offset += PRUNE_PROFILES_PER_QUERY
      ) {
        queries.push(
          pagePaths.slice(offset, offset + PRUNE_PROFILES_PER_QUERY)
        );
      }
    }
    const results = await Promise.all(queries.map(inspectProfileBatch));
    for (const decisions of results) {
      for (const [pathname, decision] of decisions) {
        if (decision.drop) {
          sets.profilePaths.delete(pathname);
          sets.profileCreatedAts.delete(pathname);
          dropped += 1;
          continue;
        }

        if (decision.createdAt) {
          sets.profileCreatedAts.set(pathname, decision.createdAt);
        }
      }
    }
    sets.pruneProfileCursor = batch[batch.length - 1];
    console.log(
      `Prune profiles page ${page}: checked ${batch.length}, dropped ${dropped.toLocaleString()} total → ${sets.profilePaths.size.toLocaleString()} profiles`
    );
    // The state is ~15 MB: writing it after every page cost more than the
    // checks themselves. Every 20 pages, a stop loses at most a minute's work.
    if (page % 20 === 0) {
      await persistCheckpoint(sets, {
        label: `prune profiles p${page}`,
        writeFiles: false
      });
    }
  }

  sets.pruneProfilesComplete = true;
  sets.pruneProfileCursor = null;
  await persistCheckpoint(sets, {
    label: "prune profiles done",
    writeFiles: false
  });
  console.log(`Prune profiles: finished, dropped ${dropped.toLocaleString()}.`);
  return dropped;
};

const pruneGroupsIntoState = async (sets) => {
  if (pruneReset) {
    sets.pruneGroupCursor = null;
    sets.pruneGroupsComplete = false;
  }

  if (sets.pruneGroupsComplete) {
    console.log("Prune groups: already complete.");
    return 0;
  }

  const addresses = pathsAfterCursor(
    sets.groupAddresses,
    sets.pruneGroupCursor
  );
  let dropped = 0;
  let page = 0;

  for (let index = 0; index < addresses.length; index += 25) {
    if (maxPages !== null && page >= maxPages) {
      console.log("Prune groups: paused. Resume with: pnpm sitemap:prune");
      return dropped;
    }

    page += 1;
    const batch = addresses.slice(index, index + 25);
    await mapPool(batch, ACCOUNT_STATS_CONCURRENCY, async (address) => {
      const decision = await inspectGroupAddress(address);

      if (decision.drop) {
        sets.groupAddresses.delete(address);
        dropped += 1;
      }
    });
    sets.pruneGroupCursor = batch[batch.length - 1];
    console.log(
      `Prune groups page ${page}: checked ${batch.length}, dropped ${dropped.toLocaleString()} total → ${sets.groupAddresses.size.toLocaleString()} groups`
    );
    await persistCheckpoint(sets, {
      label: `prune groups p${page}`,
      writeFiles: false
    });
  }

  sets.pruneGroupsComplete = true;
  sets.pruneGroupCursor = null;
  await persistCheckpoint(sets, {
    label: "prune groups done",
    writeFiles: false
  });
  console.log(`Prune groups: finished, dropped ${dropped.toLocaleString()}.`);
  return dropped;
};

const handleShutdown = async (signal) => {
  if (isShuttingDown || !checkpointContext?.sets) {
    process.exit(signal === "SIGINT" ? 130 : 143);
  }

  isShuttingDown = true;
  console.log(`\n${signal}: saving checkpoint before exit...`);

  try {
    await persistCheckpoint(checkpointContext.sets, {
      finalize: true,
      label: "interrupt"
    });
    console.log("Checkpoint saved. Resume with: npm run sitemap");
  } catch (error) {
    console.error("Failed to save checkpoint:", error);
    process.exit(1);
  }

  process.exit(signal === "SIGINT" ? 130 : 143);
};

process.on("SIGINT", () => {
  void handleShutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void handleShutdown("SIGTERM");
});

const main = async () => {
  skippedOrphanAuthorPosts = 0;
  skippedThinPosts = 0;
  skippedBlockedAppPosts = 0;

  const state =
    isFullSync && !profilesOnly && !pruneOnly
      ? createEmptyState()
      : await loadState();
  const sets = stateToSets(state);

  if (pruneOnly) {
    console.log("Sitemap mode: prune");
  } else if (profilesOnly) {
    console.log("Sitemap mode: profiles only");
  }

  console.log(
    hasUrlLimit
      ? `Sitemap URL cap: ${maxUrls.toLocaleString()}`
      : "Sitemap URL cap: none (all Lens URLs will be included)"
  );

  if (profilesOnly && isFullSync) {
    sets.accountsCursor = null;
    sets.accountsSyncComplete = false;
    console.log("Profiles: restarting accounts sync from the beginning.");
  }

  // Migrated legacy state has profiles from post authors only — walk accounts.
  if (
    !profilesOnly &&
    !isFullSync &&
    !sets.accountsSyncComplete &&
    !sets.accountsCursor
  ) {
    console.log(
      "Profiles: accounts sync incomplete; will paginate Lens accounts."
    );
  }

  const completedFullSyncAt = isFullSync ? new Date().toISOString() : null;

  checkpointContext = {
    lastFullSyncAt: isFullSync ? completedFullSyncAt : state.lastFullSyncAt,
    pendingFullSyncAt: isFullSync ? null : state.lastFullSyncAt,
    sets
  };

  let newProfiles = 0;
  let newGroups = 0;

  if (pruneOnly) {
    await pruneProfilesIntoState(sets);
    await pruneGroupsIntoState(sets);
  } else if (!skipDynamic) {
    const mode = isFullSync ? "full" : "incremental";

    if (profilesOnly) {
      console.log(`Fetching accounts from Lens indexer (${mode})...`);
      newProfiles = await fetchAccountsIntoState(sets);
    } else {
      // Post pages are not published. The walk still records authors so the
      // profile sitemap keeps picking up new accounts.
      console.log(
        `Fetching Hey posts from Lens indexer (${mode}) for profile discovery...`
      );
      const postsResult = await fetchPostsIntoState(sets);
      newProfiles += postsResult.newProfiles;

      console.log(`Fetching accounts from Lens indexer (${mode})...`);
      newProfiles += await fetchAccountsIntoState(sets);

      console.log(`Fetching groups from Lens indexer (${mode})...`);
      newGroups = await fetchGroupsIntoState(sets);

      console.log(
        `Re-checking up to ${PROFILE_RECHECK_PER_RUN.toLocaleString()} listed profiles against the index rule...`
      );
      await pruneProfilesIntoState(sets, { limit: PROFILE_RECHECK_PER_RUN });
    }
  } else if (totalTrackedUrls(sets) === STATIC_PATHS.length) {
    console.log(
      "Sitemap: skipping Lens indexer fetch (deploy build). Static pages only."
    );
  } else {
    console.log(
      `Sitemap: materializing cached URLs (deploy build) → ${sets.profilePaths.size.toLocaleString()} profiles, ${sets.groupAddresses.size.toLocaleString()} groups`
    );
  }

  checkpointContext.lastFullSyncAt =
    completedFullSyncAt ?? state.lastFullSyncAt;
  checkpointContext.pendingFullSyncAt =
    completedFullSyncAt ?? state.lastFullSyncAt;

  const result = await persistCheckpoint(sets, {
    finalize: true,
    label: "done"
  });

  console.log(
    `Sitemap generated: ${result.totalUrls.toLocaleString()} URLs in dist/`
  );
  console.log(`State saved: ${STATE_PATH}`);
  if (pruneOnly) {
    console.log(
      "Prune finished. Resume an unfinished walk with: pnpm sitemap:prune"
    );
  } else if (skipDynamic) {
    console.log(
      "Added this run: indexer fetch skipped (SITEMAP_SKIP_DYNAMIC). Use `pnpm sitemap` to crawl new profiles and groups."
    );
  } else {
    console.log(
      `Added this run: ${newProfiles.toLocaleString()} profile(s), ${newGroups.toLocaleString()} group(s). Post URLs are omitted from the sitemap.`
    );
  }
  console.log(
    `Accounts sync: ${sets.accountsSyncComplete ? "complete" : "in progress (cursor saved)"}`
  );

  if (skippedOrphanAuthorPosts > 0) {
    console.log(
      `Skipped ${skippedOrphanAuthorPosts.toLocaleString()} post(s) with deleted author (use --full to prune historical slugs from state).`
    );
  }

  if (skippedThinPosts > 0) {
    console.log(
      `Skipped ${skippedThinPosts.toLocaleString()} thin post(s) (short ritual captions like "gm"; historical slugs need --full to prune).`
    );
  }

  if (skippedBlockedAppPosts > 0) {
    console.log(
      `Skipped ${skippedBlockedAppPosts.toLocaleString()} non-Hey / Gallery Publisher post(s) (historical slugs are kept).`
    );
  }
};

main().catch((error) => {
  console.error("Failed to generate sitemap:", error);
  process.exit(1);
});
