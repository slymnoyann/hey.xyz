#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
/**
 * Captures the React markup the PHP server view (public/og/serverView*.php)
 * fills in, so the server HTML is React's own HTML and not a hand copy.
 *
 * The built app (dist/) is opened in headless Chromium with recorded Lens
 * responses in which every visible field carries a marker (`QQaccnameQQ`,
 * `qqacchandle`, `QQbody3QQ`…). React renders the page exactly as it would
 * for a visitor; the markup of `#_hey_root` is saved per locale and viewport,
 * and the PHP side swaps the markers for the real values. When a component
 * changes, the next build captures the new markup.
 *
 *   node script/captureServerViewTemplates.mjs            # from fixtures, offline
 *   node script/captureServerViewTemplates.mjs --record   # refresh fixtures (network)
 *
 * Chromium: `HEY_CAPTURE_CHROME=/path/to/chrome`, or Playwright's own
 * (`pnpm exec playwright install chromium`).
 */
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import {
  decodeFunctionData,
  decodeFunctionResult,
  encodeFunctionResult
} from "viem";
import { shapeKey, statMarker, tokenizeItem } from "./serverViewTemplate.mjs";

/** The resting player PHP puts in place of a feed video's poster button. */
const VIDEO_PLAYER_HTML = [
  "serverViewVideoPlayer.html",
  // …and the sidebar card it adds from the public bootstrap.
  "serverViewPlatformStats.html",
  // …and the stock card placeholder, for one stock and for several.
  "serverViewStockSkeleton.html",
  "serverViewStockTabsSkeleton.html"
]
  .map((name) =>
    readFileSync(new URL(`../public/og/${name}`, import.meta.url), "utf8")
  )
  // …and the link card the runtime draws (src/serverView/linkPreviewCard.ts).
  .concat(
    readFileSync(
      new URL("serverView/linkPreviewCard.html", import.meta.url),
      "utf8"
    )
  )
  .join("");

/**
 * The post article's own padding. The template is captured on a reply, which
 * uses the compact top; PHP gives a root post this one. Read from the app, so
 * a design change cannot leave the server's copy a few pixels off again.
 */
const DETAIL_POST_FRAME_CLASS =
  /export const DETAIL_POST_FRAME_CLASS =\s*"([^"]+)"/.exec(
    readFileSync(new URL("../src/data/constants.ts", import.meta.url), "utf8")
  )?.[1];
/** The card PHP puts around the home feed. */
const HOME_LIST_CLASS = /HEY_SV_HOME_LIST_CLASS = '([^']+)'/.exec(
  readFileSync(
    new URL("../public/og/serverViewPage.inc.php", import.meta.url),
    "utf8"
  )
)?.[1];
if (!DETAIL_POST_FRAME_CLASS) {
  throw new Error("DETAIL_POST_FRAME_CLASS not found in src/data/constants.ts");
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(root, "dist");
const fixtureDir = join(root, "script", "data", "server-view-fixtures");
// Generated per build (the markup follows the app's classes): kept out of
// public/ so a stale copy can never ship, and copied into dist/ at the end.
const outDir = join(root, "tmp", "server-view");
const isRecord = process.argv.includes("--record");
const isCompare = process.argv.includes("--compare");
const compareDir = join(root, "tmp", "sv-compare");

export const LOCALES = [
  "de",
  "en",
  "es",
  "fr",
  "id",
  "ja",
  "ms",
  "ru",
  "ta",
  "tr",
  "uk",
  "vi",
  "zh"
];
export const VIEWPORTS = {
  desktop: { height: 900, width: 1440 },
  mobile: { height: 915, width: 412 },
  tablet: { height: 1180, width: 820 }
};
export const ROUTES = {
  post: process.env.HEY_ROUTE_POST ?? "/posts/example",
  profile: process.env.HEY_ROUTE_PROFILE ?? "/u/hey"
};
// `--record`/`--compare` against other pages than the templates came from:
// HEY_FIXTURE_SUFFIX=-b HEY_ROUTE_PROFILE=/u/someone writes and reads
// profile-b.json, while the templates stay those of the main recording.
const FIXTURE_SUFFIX = process.env.HEY_FIXTURE_SUFFIX ?? "";

const MIME = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "text/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2"
};

const serveDist = () =>
  new Promise((resolve) => {
    const server = createServer((request, response) => {
      const url = new URL(request.url ?? "/", "http://capture");
      let file = normalize(join(distDir, decodeURIComponent(url.pathname)));

      if (!file.startsWith(distDir) || !existsSync(file) || !extname(file)) {
        file = join(distDir, "index.html");
      }

      response.writeHead(200, {
        "Content-Type": MIME[extname(file)] ?? "application/octet-stream"
      });
      response.end(readFileSync(file));
    });
    server.listen(0, "127.0.0.1", () => resolve(server));
  });

/**
 * Puts a marker in every visible field, walking the whole response: accounts
 * (by address — Apollo normalizes them, so every copy must agree), posts (by
 * id, including quoted and reposted ones) and groups (by address).
 */
const createMarker = () => {
  const accounts = new Map();
  const posts = new Map();
  const groups = new Map();
  const groupByFake = new Map();
  const groupObjects = new Map();
  const handles = new Map();
  const postMetadata = new Map();
  // An ImageKit snapshot URL: React's imageKit() rewrites only its transform
  // segment, so the template shows exactly which transform each slot asks for.
  const originals = new Map();
  // One marker per picture: a post whose image is also its first attachment
  // keeps one URL, so React dedupes it exactly as it does the real URLs.
  const byOriginal = new Map();
  const image = (name, original) => {
    if (typeof original === "string") {
      // Within one post only: synthetic rows reuse other posts' pictures.
      const scope = `${name.replace(/m\d+(cover)?$/, "")}|${original}`;
      if (byOriginal.has(scope)) return byOriginal.get(scope);
      originals.set(name, original);
      byOriginal.set(scope, `https://ik.imagekit.io/lens/QQ${name}QQ.webp`);
    }
    return `https://ik.imagekit.io/lens/QQ${name}QQ.webp`;
  };
  const keyFor = (map, id, first) =>
    map.get(id) ??
    map.set(id, map.size === 0 && first ? first : String(map.size)).get(id);

  const visit = (node) => {
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }

    if (!node || typeof node !== "object") {
      return;
    }

    if (node.__typename === "Account" && node.address) {
      const key = keyFor(accounts, String(node.address).toLowerCase(), "acc");
      const metadata = node.metadata;
      if (
        node.username?.localName &&
        !handles.has(key) &&
        !String(node.username.localName).startsWith("qq")
      ) {
        handles.set(key, node.username.localName);
      }

      if (metadata && typeof metadata === "object") {
        if (metadata.picture)
          metadata.picture = image(`a${key}pic`, metadata.picture);
        if (metadata.coverPicture)
          metadata.coverPicture = image(`a${key}cover`, metadata.coverPicture);
        if (typeof metadata.name === "string")
          metadata.name = `QQa${key}nameQQ`;
        if (typeof metadata.bio === "string") metadata.bio = `QQa${key}bioQQ`;
        for (const attribute of metadata.attributes ?? []) {
          if (attribute?.key === "location") attribute.value = `QQa${key}locQQ`;
        }
        // The page's own account shows every optional detail, each marked,
        // so PHP can keep or drop them (serverViewFill heySvProfileDetails).
        if (key === "acc") {
          const rest = (metadata.attributes ?? []).filter(
            (attribute) =>
              !["location", "website", "x"].includes(attribute?.key)
          );
          metadata.attributes = [
            ...rest,
            {
              __typename: "MetadataAttribute",
              key: "location",
              type: "STRING",
              value: "QQaacclocQQ"
            },
            {
              __typename: "MetadataAttribute",
              key: "website",
              type: "STRING",
              value: "https://qqweb.example/qqpath"
            },
            {
              __typename: "MetadataAttribute",
              key: "x",
              type: "STRING",
              value: "qqxhandle"
            }
          ];
          if (typeof metadata.bio !== "string" || !metadata.bio)
            metadata.bio = "QQaaccbioQQ";
          if ("createdAt" in node) node.createdAt = "2001-02-03T12:00:00.000Z";
        }
      }

      if (node.username && typeof node.username === "object") {
        if (typeof node.username.localName === "string") {
          node.username.localName = `qqa${key}handle`;
        }
        if (typeof node.username.value === "string") {
          node.username.value = `lens/qqa${key}handle`;
        }
      }
    }

    if (node.__typename === "Post" && node.id) {
      const key = keyFor(posts, String(node.id));
      const metadata = node.metadata;
      if (metadata?.id) postMetadata.set(key, metadata.id);
      if (
        metadata &&
        typeof metadata.content === "string" &&
        metadata.content
      ) {
        metadata.content = process.env.HEY_CAPTURE_LONG
          ? `QQp${key}bodyQQ${"\nlong line".repeat(12)}`
          : `QQp${key}bodyQQ`;
      }
      // Media items: image, video cover, audio cover, attachments, in that order.
      let media = 0;
      for (const item of [
        metadata?.image,
        metadata?.video,
        metadata?.audio,
        ...(metadata?.attachments ?? [])
      ]) {
        if (item && typeof item === "object") {
          const isAv =
            item.__typename === "MediaVideo" ||
            item.__typename === "MediaAudio" ||
            /^(?:video|audio)\//i.test(String(item.type ?? ""));
          if (typeof item.item === "string" && !isAv) {
            item.item = image(`p${key}m${media}`, item.item);
          }
          if (typeof item.cover === "string")
            item.cover = image(`p${key}m${media}cover`, item.cover);
          media++;
        }
      }
    }

    if (
      (node.__typename === "Group" || node.__typename === "PostGroupInfo") &&
      node.address
    ) {
      const real = String(node.address).toLowerCase();
      const key = groupByFake.get(real) ?? keyFor(groups, real);
      // A made-up address keeps the localized group catalog and the slug
      // registry from replacing the marker; PHP applies both itself.
      const fake = `0x${"e".repeat(40 - key.length)}${key}`;
      groupByFake.set(fake, key);
      node.address = fake;
      groupObjects.set(fake, node);
      if (node.metadata && typeof node.metadata.name === "string") {
        node.metadata.name = `QQg${key}nameQQ`;
      }
      if (node.metadata?.icon)
        node.metadata.icon = image(`g${key}icon`, node.metadata.icon);
      if (node.metadata?.coverPicture)
        node.metadata.coverPicture = image(
          `g${key}cover`,
          node.metadata.coverPicture
        );
    }

    for (const value of Object.values(node)) visit(value);
  };

  return {
    accounts,
    feedItems: new Map(),
    groupByFake,
    groupObjects,
    groupOps: new Map(),
    groups,
    handles,
    originals,
    page: {},
    postMetadata,
    posts,
    visit
  };
};

// Sidebar communities (popular groups) are the same on every page and are
// looked up by their real address: their data stays real in the template.
const UNMARKED_OPERATIONS = new Set(["Group", "GroupStats"]);

/**
 * Every row's counters set: each counter then has its token in the template
 * of that row's shape (PHP leaves out what is zero for a real post).
 */
const setAllCounters = (items) => {
  for (const item of items ?? []) {
    const target = item?.__typename === "Repost" ? item.repostOf : item;
    for (const [field, current] of Object.entries(target?.stats ?? {})) {
      if (typeof current === "number") target.stats[field] = 1;
    }
  }
};

/**
 * More row shapes than one account's recent posts happen to have: text and
 * 1–4 pictures, with and without a community, empty bodies, quotes and
 * reposts of all of them, built from the recorded posts. Every post and
 * metadata id is made unique so Apollo keeps each copy apart.
 */
const synthesizeRows = (items) => {
  const posts = items.map((item) =>
    item.__typename === "Repost" ? item.repostOf : item
  );
  const text = posts.find(
    (post) => post.metadata?.__typename === "TextOnlyMetadata"
  );
  const image = posts.find(
    (post) =>
      post.metadata?.__typename === "ImageMetadata" && post.metadata.image
  );
  const repost = items.find((item) => item.__typename === "Repost");
  if (!text || !image || !repost) return [];
  // Another person's post under every repost and quote. With one account for
  // both, the markers could not tell them apart, and PHP put the sharer's name
  // and face on someone else's post.
  const stranger = (digit) => {
    const account = structuredClone(repost.author);
    const rename = (node) => {
      if (!node || typeof node !== "object") return;
      // Apollo merges by id: names and handles would be the last one written.
      if (typeof node.id === "string") node.id = `${node.id}${digit}`;
      Object.values(node).forEach(rename);
    };
    rename(account);
    account.address = `0x${digit.repeat(40)}`;
    return account;
  };
  const pictures = [
    ...new Set(posts.map((post) => post.metadata?.image?.item).filter(Boolean))
  ].map(
    (url) =>
      posts.find((post) => post.metadata?.image?.item === url).metadata.image
  );
  let serial = 0;
  const uniquify = (node) => {
    const walk = (value) => {
      if (!value || typeof value !== "object") return;
      if (Array.isArray(value)) return value.forEach(walk);
      const type = String(value.__typename ?? "");
      if (
        value.id &&
        (type === "Post" || type === "Repost" || type.endsWith("Metadata"))
      ) {
        // One each: a sample that quotes itself is two posts, not one.
        const tag = `sv${serial++}`;
        value.id = `${value.id}${tag}`;
        if (value.slug) value.slug = `${value.slug}${tag}`;
      }
      for (const [key, child] of Object.entries(value)) {
        if (key !== "author" && key !== "app") walk(child);
      }
    };
    walk(node);
    return node;
  };
  const base = (
    source,
    { empty = false, group = true, pictureCount = 0 } = {}
  ) => {
    const post = structuredClone(source);
    post.quoteOf = null;
    // PostFeedInfo is cached by address: a feed without a group needs its own.
    if (post.feed) {
      post.feed = group
        ? post.feed
        : {
            ...post.feed,
            address: `0x${"f".repeat(39)}${serial++ % 10}`,
            group: null
          };
    }
    if (empty) post.metadata.content = "";
    if (pictureCount > 0) {
      post.metadata.image = structuredClone(pictures[0]);
      post.metadata.attachments = pictures
        .slice(1, pictureCount)
        .map((picture) => ({
          ...structuredClone(picture),
          __typename: "MediaImage"
        }));
    }
    return post;
  };
  const shapes = [];
  for (const group of [true, false]) {
    shapes.push(base(text, { group }));
    for (const pictureCount of [1, 2, 3, 4]) {
      if (pictures.length >= pictureCount)
        shapes.push(base(image, { group, pictureCount }));
    }
    shapes.push(base(image, { empty: true, group, pictureCount: 1 }));

    // VideoMetadata (with and without body text)
    if (pictures[0]) {
      for (const empty of [false, true]) {
        const videoPost = base(text, { empty, group });
        videoPost.metadata = {
          __typename: "VideoMetadata",
          attachments: [],
          attributes: [],
          content: empty ? "" : videoPost.metadata.content,
          contentWarning: null,
          id: `${videoPost.metadata.id}vid`,
          tags: null,
          video: {
            __typename: "MediaVideo",
            cover: pictures[0].item,
            duration: 12,
            durationSeconds: 12,
            height: 720,
            item: "https://static.hey.xyz/sv-video.mp4",
            license: null,
            width: 1280
          }
        };
        shapes.push(videoPost);
      }

      // AudioMetadata
      const audioPost = base(text, { group });
      audioPost.metadata = {
        __typename: "AudioMetadata",
        attachments: [],
        attributes: [],
        audio: {
          __typename: "MediaAudio",
          artist: "Artist",
          cover: pictures[0].item,
          duration: 60,
          item: "https://static.hey.xyz/sv-audio.mp3",
          license: null,
          type: "AUDIO_MP3"
        },
        content: audioPost.metadata.content,
        contentWarning: null,
        id: `${audioPost.metadata.id}aud`,
        tags: null,
        title: "Audio"
      };
      shapes.push(audioPost);
    }

    // Content warning (w) on text and 1-image posts
    const warnText = base(text, { group });
    warnText.metadata.contentWarning = "SENSITIVE";
    shapes.push(warnText);

    const warnImg = base(image, { group, pictureCount: 1 });
    warnImg.metadata.contentWarning = "SENSITIVE";
    shapes.push(warnImg);

    // ArticleMetadata, LinkMetadata, EmbedMetadata
    for (const [metaType, extra] of [
      ["ArticleMetadata", { attachments: [], title: "" }],
      ["LinkMetadata", { attachments: [], sharingLink: "https://hey.xyz" }],
      ["EmbedMetadata", { attachments: [], embed: "https://hey.xyz" }]
    ]) {
      const metaPost = base(text, { group });
      metaPost.metadata = {
        ...metaPost.metadata,
        ...extra,
        __typename: metaType
      };
      shapes.push(metaPost);
    }
  }

  // Deleted post (x)
  const deletedPost = base(text, { empty: true, group: false });
  deletedPost.isDeleted = true;
  shapes.push(deletedPost);

  // Quotes (both with group and without group)
  for (const qGroup of [true, false]) {
    for (const quoter of [
      base(text, { group: qGroup }),
      base(image, { group: qGroup, pictureCount: 1 })
    ]) {
      for (const quoted of [
        base(text, { group: qGroup }),
        base(image, { group: qGroup, pictureCount: 1 })
      ]) {
        shapes.push({
          ...structuredClone(quoter),
          quoteOf: { ...structuredClone(quoted), author: stranger("c") }
        });
      }
    }
  }
  const reposts = shapes.map((post) => ({
    ...structuredClone(repost),
    repostOf: { ...structuredClone(post), author: stranger("b") }
  }));
  return [...shapes, ...reposts].map(uniquify);
};

const markResponse = (marker, operation, data) => {
  if (!data || UNMARKED_OPERATIONS.has(operation)) {
    return data;
  }

  setAllCounters(data.posts?.items);
  setAllCounters(data.postReferences?.items);
  // The page's own post with every counter set, for the same reason.
  if (operation === "Post" && data.post?.stats) {
    for (const [field, current] of Object.entries(data.post.stats)) {
      if (typeof current === "number") data.post.stats[field] = 1;
    }
  }

  marker.visit(data);
  for (const group of data.groups?.items ?? []) {
    if (group?.address && !marker.groupOps.has(group.address))
      marker.groupOps.set(group.address, operation);
  }
  const markStats = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) markStats(item);
      return;
    }
    if (node.__typename === "PostStats") {
      for (const [field, value] of Object.entries(node)) {
        if (typeof value === "number") node[field] = statMarker(field, value);
      }
    }
    for (const value of Object.values(node)) markStats(value);
  };
  markStats(data);
  if (data.account && !marker.page.account) marker.page.account = data.account;
  if (data.post && !marker.page.post) marker.page.post = data.post;
  for (const item of [
    ...(data.posts?.items ?? []),
    ...(data.postReferences?.items ?? [])
  ]) {
    marker.feedItems.set(String(item.id), item);
  }
  if (data.accountStats) {
    const stats = data.accountStats;
    if (stats.graphFollowStats) {
      stats.graphFollowStats.followers = 412357;
      stats.graphFollowStats.following = 873;
    }
    if (stats.feedStats) stats.feedStats.posts = 23456;
  }

  return data;
};

/** 1×1 transparent PNG: images "load", as they have by handoff time. */
const PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64"
);

const PIN_POST_CONTRACT = "0x96a66659ca64fc146ee0f804cd582aada1c93e35";
const PREMIUM_CONTRACT = "0xca5bf1bc5179936cae9c60913496b54b77d1b17b";
const PINNED_POSTS_SELECTOR = "0x9f30c1d0";
const TIER_OF_SELECTOR = "0xc8f74bb8";
const EXPIRY_OF_SELECTOR = "0x8497fab9";
const MULTICALL3_AGGREGATE3_SELECTOR = "0x82ad56cb";
const SYNTHETIC_PINNED_ID = "99999999999999999999999999999991";

const MULTICALL3_ABI = [
  {
    inputs: [
      {
        components: [
          { name: "target", type: "address" },
          { name: "allowFailure", type: "bool" },
          { name: "callData", type: "bytes" }
        ],
        name: "calls",
        type: "tuple[]"
      }
    ],
    name: "aggregate3",
    outputs: [
      {
        components: [
          { name: "success", type: "bool" },
          { name: "returnData", type: "bytes" }
        ],
        name: "returnData",
        type: "tuple[]"
      }
    ],
    stateMutability: "payable",
    type: "function"
  }
];

const encodeUint256Hex = (id) =>
  `0x${BigInt(id).toString(16).padStart(64, "0")}`;

const extractAddressArg = (data) =>
  typeof data === "string" && data.length >= 74
    ? `0x${data.slice(-40).toLowerCase()}`
    : null;

const isPinnedPostsCall = (call) =>
  call?.method === "eth_call" &&
  String(call?.params?.[0]?.to ?? "").toLowerCase() === PIN_POST_CONTRACT &&
  String(call?.params?.[0]?.data ?? "")
    .toLowerCase()
    .startsWith(PINNED_POSTS_SELECTOR);

const isMulticall3Call = (call) =>
  call?.method === "eth_call" &&
  String(call?.params?.[0]?.data ?? "")
    .toLowerCase()
    .startsWith(MULTICALL3_AGGREGATE3_SELECTOR);

const answerSubcall = (
  target,
  data,
  { pinnedPostId, profileAddress, tiers }
) => {
  const to = String(target ?? "").toLowerCase();
  const hex = String(data ?? "").toLowerCase();

  if (to === PIN_POST_CONTRACT && hex.startsWith(PINNED_POSTS_SELECTOR)) {
    return {
      returnData: pinnedPostId
        ? encodeUint256Hex(pinnedPostId)
        : `0x${"0".repeat(64)}`,
      success: true
    };
  }

  if (to === PREMIUM_CONTRACT && hex.startsWith(TIER_OF_SELECTOR)) {
    const addr = extractAddressArg(hex);
    const tier =
      tiers === "capture"
        ? addr && profileAddress && addr === profileAddress
          ? 2
          : 3
        : addr && tiers && typeof tiers === "object"
          ? Number(tiers[addr] ?? 0)
          : 0;
    return { returnData: encodeUint256Hex(tier), success: true };
  }

  if (to === PREMIUM_CONTRACT && hex.startsWith(EXPIRY_OF_SELECTOR)) {
    const addr = extractAddressArg(hex);
    const active =
      tiers === "capture"
        ? true
        : Boolean(
            addr &&
              tiers &&
              typeof tiers === "object" &&
              Number(tiers[addr] ?? 0) > 0
          );
    return {
      returnData: encodeUint256Hex(active ? 9999999999n : 0n),
      success: true
    };
  }

  return { returnData: "0x", success: false };
};

const rpcHandler =
  ({ pinnedPostId = null, profileAddress = null, tiers = null } = {}) =>
  (route) => {
    let body;

    try {
      body = JSON.parse(route.request().postData() ?? "{}");
    } catch {
      body = {};
    }

    const answer = (call) => {
      if (call?.method === "eth_call") {
        const to = String(call?.params?.[0]?.to ?? "").toLowerCase();
        const data = String(call?.params?.[0]?.data ?? "").toLowerCase();

        if (data.startsWith(MULTICALL3_AGGREGATE3_SELECTOR)) {
          try {
            const { args } = decodeFunctionData({
              abi: MULTICALL3_ABI,
              data
            });
            const subcalls = args?.[0] ?? [];
            const results = subcalls.map((sub) =>
              answerSubcall(sub.target, sub.callData, {
                pinnedPostId,
                profileAddress,
                tiers
              })
            );
            return {
              id: call?.id ?? 1,
              jsonrpc: "2.0",
              result: encodeFunctionResult({
                abi: MULTICALL3_ABI,
                functionName: "aggregate3",
                result: results
              })
            };
          } catch {}
        }

        const single = answerSubcall(to, data, {
          pinnedPostId,
          profileAddress,
          tiers
        });
        if (single.success) {
          return {
            id: call?.id ?? 1,
            jsonrpc: "2.0",
            result: single.returnData
          };
        }
      }

      return {
        error: { code: -32000, message: "execution reverted" },
        id: call?.id ?? null,
        jsonrpc: "2.0"
      };
    };

    return route.fulfill({
      body: JSON.stringify(
        Array.isArray(body) ? body.map(answer) : answer(body)
      ),
      contentType: "application/json",
      status: 200
    });
  };

const rpcError = rpcHandler();

const launch = () =>
  chromium.launch({
    executablePath: process.env.HEY_CAPTURE_CHROME || undefined,
    // Sandboxes that reach the web through a proxy: use it for images too.
    proxy: process.env.HTTPS_PROXY
      ? { bypass: "127.0.0.1,localhost", server: process.env.HTTPS_PROXY }
      : undefined
  });

const record = async () => {
  const server = await serveDist();
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await launch();
  mkdirSync(fixtureDir, { recursive: true });

  for (const [name, path] of Object.entries(ROUTES)) {
    const context = await browser.newContext({ locale: "en-US" });
    const calls = [];
    await context.route("**/*.supabase.co/**", async (route) => {
      if (route.request().url().includes("/rest/v1/author_payout_totals")) {
        try {
          const fetched = await route.fetch();
          const rows = await fetched.json();
          const wei = Array.isArray(rows) ? rows[0]?.total_author_wei : null;
          if (
            typeof wei === "string" &&
            /^[0-9]+$/.test(wei) &&
            BigInt(wei) > 0n
          ) {
            calls.push({
              request: { operationName: "AuthorPayoutTotalRest" },
              response: { data: { totalWei: wei } }
            });
          }
          return route.fulfill({ response: fetched });
        } catch {}
      }
      return route.fulfill({
        body: "[]",
        contentType: "application/json",
        status: 200
      });
    });
    const recordedTiers = {};
    await context.route(/^https:\/\/rpc\.lens\.xyz(\/|$)/, async (route) => {
      let body;
      try {
        body = JSON.parse(route.request().postData() ?? "{}");
      } catch {
        body = {};
      }
      const list = Array.isArray(body) ? body : [body];
      if (!list.some((c) => isPinnedPostsCall(c) || isMulticall3Call(c)))
        return rpcError(route);
      try {
        const fetched = await route.fetch();
        const json = await fetched.json();
        const items = Array.isArray(json) ? json : [json];
        const nowSec = Math.floor(Date.now() / 1000);
        for (const [index, call] of list.entries()) {
          const result = items[index]?.result;
          if (
            isPinnedPostsCall(call) &&
            typeof result === "string" &&
            /^0x[0-9a-f]{64}$/i.test(result)
          ) {
            const id = BigInt(result);
            if (id > 0n) {
              calls.push({
                request: { operationName: "PinnedPostRpc" },
                response: { data: { pinnedPostId: id.toString() } }
              });
            }
          } else if (isMulticall3Call(call) && typeof result === "string") {
            try {
              const { args } = decodeFunctionData({
                abi: MULTICALL3_ABI,
                data: call.params[0].data
              });
              const subcalls = args?.[0] ?? [];
              const decoded = decodeFunctionResult({
                abi: MULTICALL3_ABI,
                data: result,
                functionName: "aggregate3"
              });
              const rawTiers = {};
              const rawExpiry = {};
              for (const [si, sub] of subcalls.entries()) {
                const res = decoded?.[si];
                if (!res?.success || !/^0x[0-9a-f]{64}$/i.test(res.returnData))
                  continue;
                const to = String(sub.target ?? "").toLowerCase();
                const hex = String(sub.callData ?? "").toLowerCase();
                const addr = extractAddressArg(hex);
                if (
                  to === PIN_POST_CONTRACT &&
                  hex.startsWith(PINNED_POSTS_SELECTOR)
                ) {
                  const id = BigInt(res.returnData);
                  if (id > 0n) {
                    calls.push({
                      request: { operationName: "PinnedPostRpc" },
                      response: { data: { pinnedPostId: id.toString() } }
                    });
                  }
                } else if (to === PREMIUM_CONTRACT && addr) {
                  if (hex.startsWith(TIER_OF_SELECTOR))
                    rawTiers[addr] = Number(BigInt(res.returnData));
                  else if (hex.startsWith(EXPIRY_OF_SELECTOR))
                    rawExpiry[addr] = Number(BigInt(res.returnData));
                }
              }
              for (const [addr, tier] of Object.entries(rawTiers)) {
                if (tier >= 1 && tier <= 3 && (rawExpiry[addr] ?? 0) > nowSec) {
                  recordedTiers[addr] = tier;
                }
              }
            } catch {}
          }
        }
        return route.fulfill({ response: fetched });
      } catch {
        return rpcError(route);
      }
    });
    const page = await context.newPage();
    page.on("response", async (response) => {
      if (
        response.url().startsWith("https://api.lens.xyz") &&
        response.request().method() === "POST"
      ) {
        try {
          calls.push({
            request: JSON.parse(response.request().postData() ?? "null"),
            response: await response.json()
          });
        } catch {}
      }
    });
    await page.goto(base + path, { timeout: 90_000, waitUntil: "load" });
    await page.waitForFunction(
      () => document.querySelectorAll("#_hey_root article").length > 0,
      undefined,
      { timeout: 60_000 }
    );
    await page.waitForTimeout(3000);
    if (Object.keys(recordedTiers).length > 0) {
      calls.push({
        request: { operationName: "PremiumTiersRpc" },
        response: { data: { tiers: recordedTiers } }
      });
    }
    writeFileSync(
      join(fixtureDir, `${name}${FIXTURE_SUFFIX}.json`),
      `${JSON.stringify(calls)}\n`
    );
    console.log(`recorded ${name}: ${calls.length} calls`);
    await context.close();
  }

  await browser.close();
  server.close();
};

/** Locale data the PHP formatters need, straight from Chromium's Intl. */
const exportIntl = (page) =>
  page.evaluate(() => {
    const locale = document.documentElement.lang || navigator.language;
    const months = Array.from({ length: 12 }, (_, month) =>
      new Intl.DateTimeFormat(locale, { month: "short" }).format(
        new Date(Date.UTC(2026, month, 15))
      )
    );
    const number = new Intl.NumberFormat(locale).formatToParts(1234567.5);

    return {
      decimal: number.find((part) => part.type === "decimal")?.value ?? ".",
      group: number.find((part) => part.type === "group")?.value ?? ",",
      locale,
      months
    };
  });

/**
 * Screenshot React with the recorded data, then the PHP fill of the same data
 * in a page that never runs the app, with the same stylesheets. The pixel
 * diff is computed by script/diffServerView.py.
 */
const compareWithPhp = async ({
  base,
  context,
  locale,
  name,
  now,
  page,
  path,
  viewport
}) => {
  mkdirSync(compareDir, { recursive: true });
  const stem = join(compareDir, `${locale}-${name}-${viewport}`);
  await page.evaluate(() => document.querySelector(".hey-snowfall")?.remove());
  await page.screenshot({ path: `${stem}-react.png` });
  const sheets = await page.evaluate(() =>
    [...document.querySelectorAll('link[rel="stylesheet"]')].map(
      (link) => link.href
    )
  );
  writeFileSync(
    `${stem}-react.html`,
    await page.evaluate(() => document.getElementById("_hey_root").innerHTML)
  );
  const php = spawnSync(
    "php",
    [
      join(root, "script", "renderServerView.php"),
      locale,
      name,
      viewport,
      join(fixtureDir, `${name}${FIXTURE_SUFFIX}.json`),
      String(now)
    ],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }
  );
  if (php.stderr) console.log(`  php: ${php.stderr.trim()}`);
  writeFileSync(`${stem}-php.html`, php.stdout);
  const server = await context.newPage();
  await server.route(/\/assets\/.*\.js$/, (route) => route.abort());
  await server.goto(base + path, { waitUntil: "load" });
  await server.evaluate(
    ({ html, runtime, sheets }) => {
      document.getElementById("_hey_boot")?.remove();
      // Only the rules the template carries: the app sheet is not loaded yet
      // when the server view paints.
      for (const link of document.querySelectorAll('link[rel="stylesheet"]'))
        link.remove();
      void sheets;
      document.getElementById("_hey_root").innerHTML = html;
      // innerHTML does not run scripts: run the server view runtime as PHP's
      // page would, right after the markup.
      const script = document.createElement("script");
      script.textContent = runtime;
      document.body.append(script);
    },
    {
      html: php.stdout,
      runtime: readFileSync(join(outDir, "runtime.js"), "utf8"),
      sheets
    }
  );
  await server
    .waitForLoadState("networkidle", { timeout: 20_000 })
    .catch(() => {});
  await server
    .waitForFunction(
      () => [...document.images].every((image) => image.complete),
      undefined,
      { timeout: 20_000 }
    )
    .catch(() => {});
  await server.waitForTimeout(500);
  // The app never boots here, so undo the boot failsafe before the shot.
  await server.evaluate(() => {
    document.documentElement.removeAttribute("data-hey-app-failed");
    for (const node of document.body.children) {
      if (node.id !== "_hey_root" && node.tagName === "DIV" && !node.id)
        node.remove();
    }
  });
  await server.screenshot({ path: `${stem}-php.png` });
  console.log(`compared ${locale} ${name} ${viewport}`);
};

/** Localized community names (PostedInGroup) for PHP, one file per locale. */
const exportGroupNames = async (locales) => {
  const bundle = join(root, "tmp", "sv-group-catalog.mjs");
  const built = spawnSync(
    join(root, "node_modules", ".bin", "esbuild"),
    [
      join(root, "script", "serverView", "groupCatalog.entry.ts"),
      "--bundle",
      "--platform=node",
      "--format=esm",
      "--log-level=warning",
      `--outfile=${bundle}`
    ],
    { encoding: "utf8" }
  );
  if (built.status !== 0) throw new Error(built.stderr);
  const {
    exportGroupNames: run,
    exportLabels,
    hiddenGroupAddresses
  } = await import(`${bundle}?${Date.now()}`);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    join(outDir, "hidden-groups.json"),
    `${JSON.stringify(hiddenGroupAddresses())}\n`
  );
  const names = await run(locales);
  const labels = await exportLabels(locales);
  for (const locale of locales) {
    mkdirSync(join(outDir, locale), { recursive: true });
    writeFileSync(
      join(outDir, locale, "groups.json"),
      `${JSON.stringify(names[locale])}\n`
    );
    writeFileSync(
      join(outDir, locale, "labels.json"),
      `${JSON.stringify(labels[locale])}\n`
    );
  }
};

/**
 * The app's own GraphQL documents, from the recordings: PHP asks Lens for
 * exactly the fields React renders.
 */
const exportQueries = () => {
  const queries = {};
  for (const name of Object.keys(ROUTES)) {
    for (const call of JSON.parse(
      readFileSync(join(fixtureDir, `${name}.json`), "utf8")
    )) {
      for (const request of [call.request].flat()) {
        if (request?.operationName && request.query)
          queries[request.operationName] ??= request.query;
      }
    }
  }
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "queries.json"), `${JSON.stringify(queries)}\n`);
};

/** script/data/server-view-fixtures/goldens.json, read by serverViewFill.test.php. */
const exportGoldens = async () => {
  const bundle = join(root, "tmp", "sv-goldens.mjs");
  const built = spawnSync(
    join(root, "node_modules", ".bin", "esbuild"),
    [
      join(root, "script", "serverView", "goldens.entry.ts"),
      "--bundle",
      "--platform=node",
      "--format=esm",
      "--log-level=warning",
      "--define:import.meta.env={}",
      `--outfile=${bundle}`
    ],
    { encoding: "utf8" }
  );
  if (built.status !== 0) throw new Error(built.stderr);
  const { buildGoldens } = await import(`${bundle}?${Date.now()}`);
  const fixtures = Object.keys(ROUTES).map((name) =>
    JSON.parse(readFileSync(join(fixtureDir, `${name}.json`), "utf8"))
  );
  writeFileSync(
    join(fixtureDir, "goldens.json"),
    `${JSON.stringify(buildGoldens(fixtures))}\n`
  );
};

const capture = async () => {
  const runtime = spawnSync(
    process.execPath,
    [join(root, "script", "buildServerViewRuntime.mjs")],
    {
      stdio: "inherit"
    }
  );
  if (runtime.status !== 0) throw new Error("server view runtime build failed");
  exportQueries();
  await exportGoldens();
  await exportGroupNames(
    process.env.HEY_CAPTURE_LOCALES?.split(",") ?? LOCALES
  );
  const server = await serveDist();
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await launch();
  const now = Date.now();
  mkdirSync(outDir, { recursive: true });

  // Every page × language × layout is independent: a few at a time.
  const fixtures = Object.fromEntries(
    Object.keys(ROUTES).map((name) => [
      name,
      JSON.parse(
        readFileSync(join(fixtureDir, `${name}${FIXTURE_SUFFIX}.json`), "utf8")
      )
    ])
  );
  const only = process.env.HEY_CAPTURE_LOCALES?.split(",");
  const jobs = [];
  for (const [name, path] of Object.entries(ROUTES)) {
    for (const locale of only ?? LOCALES) {
      for (const [viewport, size] of Object.entries(VIEWPORTS)) {
        jobs.push({ locale, name, path, size, viewport });
      }
    }
  }
  const captureOne = async ({ locale, name, path, size, viewport }) => {
    const fixture = fixtures[name];
    const marker = createMarker();
    const used = new Map();
    const context = await browser.newContext({
      // The PHP page loads the runtime as a file; here it is inlined.
      bypassCSP: isCompare,
      ignoreHTTPSErrors: Boolean(process.env.HTTPS_PROXY),
      locale,
      reducedMotion: "reduce",
      timezoneId: "UTC",
      viewport: size
    });
    await context.route("**/*", (route) => {
      const request = route.request();
      const url = request.url();

      if (
        url.startsWith(base) ||
        url.startsWith("https://api.lens.xyz") ||
        url.startsWith("https://rpc.lens.xyz") ||
        url.includes(".supabase.co")
      ) {
        return route.fallback();
      }

      if (request.resourceType() !== "image") return route.abort();
      // Marker images load the real picture, so tiles that measure the
      // natural size lay out exactly as they do for the real post.
      const name = url.match(/\/QQ([a-z0-9]+)QQ\.webp/)?.[1];
      const original = name ? marker.originals.get(name) : null;
      if (name && !original) {
        return route.fulfill({
          body: PIXEL,
          contentType: "image/png",
          status: 200
        });
      }
      const real = original
        ? original
            .replace(/^lens:\/\//, "https://api.grove.storage/")
            .replace(/^ipfs:\/\//, "https://gw.ipfs-lens.dev/ipfs/")
        : url;
      return route.fetch({ url: real }).then(
        (response) => route.fulfill({ response }).catch(() => {}),
        () =>
          route
            .fulfill({ body: PIXEL, contentType: "image/png", status: 200 })
            .catch(() => {})
      );
    });
    const profileAccountAddress = (() => {
      for (const call of fixture) {
        const reqs = [call.request].flat();
        const resps = [call.response].flat();
        const idx = reqs.findIndex((r) => r?.operationName === "Account");
        const addr = idx >= 0 ? resps[idx]?.data?.account?.address : null;
        if (typeof addr === "string" && addr.startsWith("0x")) {
          return addr.toLowerCase();
        }
      }
      return null;
    })();
    const recordedEarningsWei = isCompare
      ? (fixture.find(
          (call) => call.request?.operationName === "AuthorPayoutTotalRest"
        )?.response?.data?.totalWei ?? null)
      : name === "profile"
        ? "421500000000000000000"
        : null;
    await context.route("**/*.supabase.co/**", (route) => {
      if (
        route.request().url().includes("/rest/v1/author_payout_totals") &&
        recordedEarningsWei &&
        profileAccountAddress
      ) {
        return route.fulfill({
          body: JSON.stringify([
            {
              payout_author_address: profileAccountAddress,
              total_author_wei: recordedEarningsWei
            }
          ]),
          contentType: "application/json",
          status: 200
        });
      }
      return route.fulfill({
        body: "[]",
        contentType: "application/json",
        status: 200
      });
    });
    const recordedPinnedId = isCompare
      ? (fixture.find((call) => call.request?.operationName === "PinnedPostRpc")
          ?.response?.data?.pinnedPostId ?? null)
      : name === "profile"
        ? SYNTHETIC_PINNED_ID
        : null;
    const recordedTiersMap = isCompare
      ? (fixture.find(
          (call) => call.request?.operationName === "PremiumTiersRpc"
        )?.response?.data?.tiers ?? null)
      : "capture";
    await context.route(
      /^https:\/\/rpc\.lens\.xyz(\/|$)/,
      rpcHandler({
        pinnedPostId: recordedPinnedId,
        profileAddress: profileAccountAddress,
        tiers: recordedTiersMap
      })
    );
    await context.route("https://api.lens.xyz/**", (route) => {
      const request = JSON.parse(route.request().postData() ?? "null");
      const ops = (Array.isArray(request) ? request : [request]).map(
        (item) => item?.operationName
      );
      const bodies = Array.isArray(request) ? request : [request];
      const replies = ops.map((op, index) => {
        if (
          op === "Post" &&
          !isCompare &&
          name === "profile" &&
          String(bodies[index]?.variables?.request?.post ?? "") ===
            SYNTHETIC_PINNED_ID
        ) {
          const feedCall = fixture.find((call) =>
            [call.request]
              .flat()
              .some((r) => r?.operationName === "PostsFeedLite")
          );
          const feedIdx = [feedCall?.request]
            .flat()
            .findIndex((r) => r?.operationName === "PostsFeedLite");
          const feedItems =
            [feedCall?.response].flat()[feedIdx]?.data?.posts?.items ?? [];
          const source =
            feedItems.find(
              (item) =>
                item?.__typename === "Post" &&
                item.metadata?.__typename === "TextOnlyMetadata"
            ) ?? feedItems.find((item) => item?.__typename === "Post");
          if (source) {
            const pinned = structuredClone(source);
            pinned.id = SYNTHETIC_PINNED_ID;
            pinned.slug = "svpinned";
            pinned.quoteOf = null;
            if (pinned.feed) {
              pinned.feed = {
                ...pinned.feed,
                address: `0x${"e".repeat(40)}`,
                group: null
              };
            }
            const reply = { data: { post: pinned } };
            markResponse(marker, "Post", reply.data);
            return reply;
          }
        }
        // Profile feed: the recorded first page plus the synthetic rows,
        // served ten at a time as the page scrolls (capture only).
        const cursor = bodies[index]?.variables?.request?.cursor;
        if (
          op === "PostsFeedLite" &&
          marker.feedQueue &&
          String(cursor ?? "").startsWith("svpage:")
        ) {
          const offset = Number(String(cursor).slice(7));
          const items = structuredClone(
            marker.feedQueue.slice(offset, offset + 10)
          );
          const next =
            offset + 10 < marker.feedQueue.length
              ? `svpage:${offset + 10}`
              : null;
          const reply = {
            data: {
              posts: {
                __typename: "PaginatedAnyPostsResult",
                items,
                pageInfo: {
                  __typename: "PaginatedResultInfo",
                  next,
                  prev: null
                }
              }
            }
          };
          markResponse(marker, op, reply.data);
          return reply;
        }
        const candidates = fixture.filter((call) => {
          const recorded = Array.isArray(call.request)
            ? call.request
            : [call.request];
          return recorded.some((item) => item?.operationName === op);
        });
        const count = used.get(op) ?? 0;
        used.set(op, count + 1);
        const wantedPost =
          op === "Post"
            ? String(bodies[index]?.variables?.request?.post ?? "")
            : "";
        // The recorded answer to this very question. Taken in turn, a question
        // asked twice gets the next one's answer: another person's name and face
        // on every profile.
        const asked = JSON.stringify(bodies[index]?.variables ?? {});
        const tests = [
          (item) => JSON.stringify(item.variables ?? {}) === asked,
          (item) =>
            wantedPost !== "" &&
            String(item.variables?.request?.post ?? "") === wantedPost
        ].map(
          (test) => (item) =>
            Boolean(item) && item.operationName === op && test(item)
        );
        const findCall = (test) =>
          candidates.find((call) => [call.request].flat().some(test));
        const call =
          tests.map(findCall).find(Boolean) ??
          candidates[Math.min(count, candidates.length - 1)];
        const recorded = [call?.request].flat();
        const responses = [call?.response].flat();
        const at = [...tests, (item) => item?.operationName === op]
          .map((test) => recorded.findIndex(test))
          .find((found) => found >= 0);
        const reply = structuredClone(responses[at] ?? { data: null });
        if (
          op === "PostsFeedLite" &&
          !cursor &&
          !isCompare &&
          !process.env.HEY_FIXTURE_SUFFIX &&
          name === "profile" &&
          reply.data?.posts?.items
        ) {
          // Every time: the app may ask for its first page again.
          marker.feedQueue ??= [
            ...reply.data.posts.items,
            ...synthesizeRows(reply.data.posts.items)
          ];
          reply.data.posts.items = structuredClone(
            marker.feedQueue.slice(0, 10)
          );
          reply.data.posts.pageInfo = {
            __typename: "PaginatedResultInfo",
            next: "svpage:10",
            prev: null
          };
        }
        if (!isCompare) markResponse(marker, op, reply.data);
        return reply;
      });
      return route.fulfill({
        body: JSON.stringify(Array.isArray(request) ? replies : replies[0]),
        contentType: "application/json",
        status: 200
      });
    });
    await context.addInitScript((frozen) => {
      const RealDate = Date;
      // Relative times ("37 min") are rendered against capture time; PHP
      // recomputes them, so the clock only has to be stable.
      globalThis.Date = class extends RealDate {
        constructor(...args) {
          super(...(args.length ? args : [frozen]));
        }
        static now() {
          return frozen;
        }
      };
    }, now);
    const page = await context.newPage();
    await page.goto(base + path, { timeout: 90_000, waitUntil: "load" });
    await page.waitForFunction(
      () =>
        document.querySelectorAll("#_hey_root article[data-feed-post-id]")
          .length > 0,
      undefined,
      { timeout: 60_000 }
    );
    await page.waitForTimeout(2500);
    // Load the synthetic feed pages: scroll until no new rows arrive.
    if (!isCompare && name === "profile") {
      let previous = -1;
      let stable = 0;
      for (let round = 0; round < 40; round++) {
        const count = await page.evaluate(
          () =>
            document.querySelectorAll("#_hey_root article[data-feed-post-id]")
              .length
        );
        if (process.env.HEY_CAPTURE_DEBUG)
          console.log(`  ${locale} ${viewport} rows: ${count}`);
        // Every queued row on screen, or four quiet rounds: done.
        const ids = await page.evaluate(() =>
          [
            ...document.querySelectorAll(
              "#_hey_root article[data-feed-post-id]"
            )
          ].map((row) => row.getAttribute("data-feed-post-id"))
        );
        const missingRows = (marker.feedQueue ?? []).filter(
          (item) => !ids.includes(String(item.id))
        );
        if (marker.feedQueue && missingRows.length === 0) break;
        stable = count === previous ? stable + 1 : 0;
        if (stable >= 4) break;
        previous = count;
        // The feed scrolls inside the main column (its sentinel's root).
        await page.evaluate(() => {
          const row = document.querySelector(
            "#_hey_root article[data-feed-post-id]"
          );
          for (let node = row?.parentElement; node; node = node.parentElement) {
            const { overflowY } = getComputedStyle(node);
            if (
              (overflowY === "auto" || overflowY === "scroll") &&
              node.scrollHeight > node.clientHeight
            ) {
              node.scrollTop = node.scrollHeight;
            }
          }
          window.scrollTo(0, document.documentElement.scrollHeight);
        });
        await page.waitForTimeout(1500);
      }
      // A shape missing from the capture would end real feeds early: fail
      // the job loudly instead of shipping an incomplete set.
      const shown = await page.evaluate(() =>
        [
          ...document.querySelectorAll("#_hey_root article[data-feed-post-id]")
        ].map((row) => row.getAttribute("data-feed-post-id"))
      );
      const notShown = (marker.feedQueue ?? []).filter(
        (item) => !shown.includes(String(item.id))
      );
      // React leaves some rows out on purpose (e.g. deleted posts); only a
      // shape that no rendered row has is a real gap.
      const shownShapes = new Set(
        shown
          .map((id) => marker.feedItems.get(String(id)))
          .filter(Boolean)
          .map((item) => shapeKey(item))
      );
      const lostShapes = [
        ...new Set(
          notShown
            .map((item) => marker.feedItems.get(String(item.id)) ?? item)
            .filter((item) => !item.isDeleted && !item.repostOf?.isDeleted)
            .map((item) => shapeKey(item))
            .filter((key) => !shownShapes.has(key))
        )
      ];
      if (lostShapes.length > 0) {
        throw new Error(
          `${locale} ${name} ${viewport}: shapes never rendered: ${lostShapes.join(", ")}`
        );
      }
      await page.evaluate(() => {
        window.scrollTo(0, 0);
        for (const node of document.querySelectorAll("*")) {
          if (node.scrollTop > 0) node.scrollTop = 0;
        }
      });
      await page.waitForTimeout(800);
    }
    await page
      .waitForLoadState("networkidle", { timeout: 20_000 })
      .catch(() => {});
    await page
      .waitForFunction(
        () => [...document.images].every((image) => image.complete),
        undefined,
        { timeout: 20_000 }
      )
      .catch(() => {});
    await page.waitForTimeout(500);
    const html = await page.evaluate(() => {
      document.querySelector(".hey-snowfall")?.remove();
      return document.getElementById("_hey_root")?.innerHTML ?? "";
    });
    if (isCompare) {
      await compareWithPhp({
        base,
        context,
        locale,
        name,
        now,
        page,
        path,
        viewport
      });
      await context.close();
      return;
    }
    // The rules this page's markup uses, so the server view paints styled
    // without waiting for the deferred app sheet.
    // PHP uses the profile shell for Home. Keep guest tabs and invitation
    // in sync with the same build, locale and viewport as its feed.
    let homeChrome = "";
    if (name === "profile") {
      const home = await context.newPage();
      await home.goto(`${base}/`, { waitUntil: "domcontentloaded" });
      const header = home.locator("[data-home-chrome]").first();
      await header.locator("button").first().waitFor({ state: "attached" });
      homeChrome = await header.innerHTML();
      await home.close();
    }
    const css = await page.evaluate((playerHtml) => {
      const root = document.getElementById("_hey_root");
      // PHP swaps feed video posters for Video.tsx's resting player
      // (serverViewVideoPlayer.html): its rules must be in the sheet too.
      const probe = document.createElement("div");
      probe.hidden = true;
      probe.innerHTML = playerHtml;
      root.append(probe);
      // Post bodies are filled later, so markup rules stay whatever they match.
      // …and so do the classes the runtime adds (show-more clamp, frames).
      const keepAlways =
        /\.markup|\.linkify|^:root|^:host|^html|^body|^\*|7lh|black_82|post-show-more|\.invisible|\.shrink-0|\.min-w-0|\.justify-center|\.items-center|\.flex-col|\.overflow-hidden/;
      const strip = (selector) =>
        selector
          .replace(
            /(?<!\\)::?(before|after|placeholder|backdrop|marker|selection|-webkit-[\w-]+)/g,
            ""
          )
          .replace(
            /(?<!\\):(hover|focus|focus-visible|focus-within|active|visited|disabled|checked|empty|not\([^)]*\)|has\([^)]*\)|is\([^)]*\)|where\([^)]*\)|first-child|last-child|only-child|nth-[\w-]+\([^)]*\))/g,
            ""
          )
          .trim() || "*";
      // A selector list, split on its top-level commas only: `:where(.a, .b)`
      // is one selector, and its halves are not valid ones (which kept them).
      const splitSelectors = (text) => {
        const out = [];
        let depth = 0;
        let start = 0;
        for (let i = 0; i < text.length; i += 1) {
          const c = text[i];
          if (c === "\\") i += 1;
          else if (c === "(" || c === "[") depth += 1;
          else if (c === ")" || c === "]") depth -= 1;
          else if (c === "," && depth === 0) {
            out.push(text.slice(start, i));
            start = i + 1;
          }
        }
        out.push(text.slice(start));
        return out;
      };
      const used = (selectorText) =>
        splitSelectors(selectorText).some((selector) => {
          if (keepAlways.test(selector.trim())) return true;
          try {
            return (
              Boolean(root.querySelector(strip(selector))) ||
              document.documentElement.matches(strip(selector)) ||
              document.body.matches(strip(selector))
            );
          } catch {
            return true;
          }
        });
      const walk = (rules) => {
        let out = "";
        for (const rule of rules) {
          if (rule instanceof CSSStyleRule) {
            if (used(rule.selectorText)) out += rule.cssText;
          } else if (
            rule instanceof CSSMediaRule ||
            rule instanceof CSSSupportsRule ||
            (typeof CSSLayerBlockRule !== "undefined" &&
              rule instanceof CSSLayerBlockRule)
          ) {
            const inner = walk(rule.cssRules);
            if (inner) {
              const head = rule.cssText.slice(0, rule.cssText.indexOf("{"));
              out += `${head}{${inner}}`;
            }
          } else if (rule instanceof CSSKeyframesRule) {
            keyframes.push(rule);
          } else {
            // @font-face, @property, @layer order: always.
            out += rule.cssText;
          }
        }
        return out;
      };
      const keyframes = [];
      let out = "";
      for (const sheet of document.styleSheets) {
        try {
          if (sheet.href && !sheet.href.includes("/assets/")) continue;
          out += walk(sheet.cssRules);
        } catch {
          // Cross-origin sheet.
        }
      }
      // Animations only when a kept rule names them.
      for (const rule of keyframes) {
        if (out.includes(rule.name)) out += rule.cssText;
      }
      probe.remove();
      return out;
    }, `${VIDEO_PLAYER_HTML}${homeChrome}<div class="${DETAIL_POST_FRAME_CLASS}"></div><div class="${HOME_LIST_CLASS}"></div><div class="mt-2 h-11 overflow-hidden rounded-panel border border-border-default"></div>`);
    const split = await page.evaluate((syntheticPinnedId) => {
      const root = document.getElementById("_hey_root").cloneNode(true);
      // Decorative overlays React mounts on its own (seasonal snowfall).
      for (const node of root.querySelectorAll(".hey-snowfall")) node.remove();
      root
        .querySelector(".page-enter")
        ?.append(document.createComment("hey:column-end"));
      root
        .querySelector("[data-sidebar-invite]")
        ?.after(document.createComment("hey:end-invite"));
      // Profile details (Account/Details.tsx): each optional item between
      // comments, so PHP drops the ones this account does not have.
      const wrap = (element, key) => {
        if (!element) return;
        element.before(document.createComment(`opt:${key}`));
        element.after(document.createComment(`/opt:${key}`));
      };
      const textElement = (needle) => {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (node.data.includes(needle)) return node.parentElement;
        }
        return null;
      };
      const joined = new Intl.DateTimeFormat(
        document.documentElement.lang || navigator.language,
        {
          month: "short",
          year: "numeric"
        }
      ).format(new Date("2001-02-03T12:00:00.000Z"));
      const joinedText = textElement(joined);
      if (joinedText) {
        for (const node of joinedText.childNodes) {
          if (node.nodeType === 3)
            node.data = node.data.replace(joined, "QQjoinedQQ");
        }
      }
      const location = textElement("QQaacclocQQ")?.parentElement;
      const joinedItem = joinedText?.parentElement;
      const metaRow = (location ?? joinedItem)?.parentElement;
      wrap(location, "loc");
      wrap(joinedItem, "joined");
      wrap(metaRow, "metarow");
      wrap(root.querySelector('a[href^="https://qqweb.example"]'), "web");
      const x = root.querySelector('a[href="https://x.com/qqxhandle"]');
      wrap(x, "x");
      const other = x?.parentElement?.querySelector(":scope > span.min-w-0");
      if (other?.firstElementChild) wrap(other.firstElementChild, "other");
      wrap(textElement("QQaaccbioQQ")?.closest("div.markup.linkify"), "bio");

      // Profile earnings pill (ProfileAuthorSocialPaymentTotal) and gift button
      // (ProfilePremiumUpgradeCue): optional per account.
      const earningsBtn = [...root.querySelectorAll("button")].find(
        (btn) =>
          btn.querySelector('img[src*="gho"]') &&
          btn.textContent?.includes("GHO")
      );
      if (earningsBtn) {
        const narrowSpan = earningsBtn.querySelector("span.sm\\:hidden");
        const fullSpan = earningsBtn.querySelector("span.hidden.sm\\:inline");
        const fullText = fullSpan?.textContent?.trim() ?? "";
        if (narrowSpan) narrowSpan.textContent = "{{earnings:narrow}}";
        if (fullSpan) fullSpan.textContent = "{{earnings:full}}";
        const title = earningsBtn.getAttribute("title");
        if (title && fullText) {
          earningsBtn.setAttribute(
            "title",
            title.replaceAll(fullText, "{{earnings:full}}")
          );
        }
        wrap(earningsBtn, "earnings");
        const actionBar = earningsBtn.parentElement;
        if (actionBar) {
          const giftBtn = [...actionBar.querySelectorAll("button")].find(
            (btn) =>
              btn !== earningsBtn &&
              !btn.hasAttribute("aria-haspopup") &&
              btn.querySelector("svg") &&
              !btn.textContent?.trim()
          );
          if (giftBtn) wrap(giftBtn, "gift");
        }
      }

      // Founded communities: the scroll button exists only when the strip
      // overflows (FounderCommunities canScrollNext); the runtime measures it.
      const strip = root.querySelector("button[aria-controls]")?.parentElement;
      if (strip?.querySelector(":scope > ul"))
        strip.append(document.createComment("sv-sc:0"));

      // Attachment frames: the runtime sizes them for the reader's window.
      for (const button of root.querySelectorAll(
        '[data-hey-attachment-index="0"]'
      )) {
        button.parentElement?.parentElement?.prepend(
          document.createComment("svframe")
        );
      }
      const rows = [
        ...root.querySelectorAll("article[data-feed-post-id]")
      ].filter((article) => !article.parentElement.closest("article"));
      if (rows.length === 0)
        return { between: [], lists: [], page: root.innerHTML, rows: [] };
      // The row unit is the article's ancestor that sits directly in the list.
      let list = rows[0].parentElement;
      while (!rows.every((row) => list.contains(row)))
        list = list.parentElement;
      const units = rows.map((row) => {
        let unit = row;
        while (unit.parentElement !== list) unit = unit.parentElement;
        return unit;
      });
      const out = units.map((unit, index) => ({
        html: unit.outerHTML,
        id: rows[index].getAttribute("data-feed-post-id")
      }));
      let pinned = null;
      const pinnedRow = rows.find(
        (row) => row.getAttribute("data-feed-post-id") === syntheticPinnedId
      );
      if (pinnedRow) {
        const contextAloneEl = pinnedRow.querySelector(
          ':scope > div[data-parts="1"]'
        );
        const badgeSpan = contextAloneEl?.querySelector(":scope > span");
        const pinnedInnerEl = pinnedRow.querySelector(
          ":scope > div.flex:not([data-parts])"
        );
        const unpinnedNoGroupRow = rows.find(
          (row) =>
            row !== pinnedRow && !row.querySelector(":scope > div[data-parts]")
        );
        const unpinnedInnerEl = unpinnedNoGroupRow?.querySelector(
          ":scope > div.flex:not([data-parts])"
        );
        if (contextAloneEl && badgeSpan) {
          pinned = {
            contextAlone: contextAloneEl.outerHTML,
            pinnedInner: pinnedInnerEl?.className ?? "",
            trailing: `<span aria-hidden="true" class="shrink-0 text-text-secondary">·</span>${badgeSpan.outerHTML}`,
            unpinnedInner: unpinnedInnerEl?.className ?? ""
          };
        }
      }
      // Lists of communities (founded groups, sidebars): one item template.
      const lists = [];
      for (const container of root.querySelectorAll("ul, ol")) {
        const items = [...container.children];
        const addresses = items.map(
          (item) =>
            item
              .querySelector('a[href^="/g/0xeeee"]')
              ?.getAttribute("href")
              ?.slice(3) ?? null
        );
        if (items.length < 1 || addresses.some((address) => !address)) continue;
        lists.push({ addresses, items: items.map((item) => item.outerHTML) });
        for (const item of items) item.remove();
        container.append(
          document.createComment(`hey:list:${lists.length - 1}`)
        );
      }
      const first = units[0];
      const between = [];
      for (
        let node = first;
        node && node !== units.at(-1);
        node = node.nextSibling
      ) {
        if (node.nodeType === 1 && !units.includes(node))
          between.push(node.outerHTML);
      }
      first.before(document.createComment("hey:rows"));
      for (const unit of units) unit.remove();
      return { between, lists, page: root.innerHTML, pinned, rows: out };
    }, SYNTHETIC_PINNED_ID);
    const rowTemplates = {};
    const problems = [];
    const unnamed = new Set();
    for (const row of split.rows) {
      if (row.id === SYNTHETIC_PINNED_ID) continue;
      const item = marker.feedItems.get(row.id);
      if (!item) {
        problems.push(`no data for row ${row.id}`);
        continue;
      }
      const key = shapeKey(item);
      const { html: template, missing } = tokenizeItem(row.html, item, marker);
      if (missing.length)
        problems.push(`${key}: unplaced ${missing.join(",")}`);
      // A shared post carries its author's name, never the sharer's. In a
      // self-quote both are one marker: any other sample of the shape is better.
      const shared = item.__typename === "Repost" ? item.repostOf : item;
      const owners = [
        shared !== item && "repostOf.author",
        shared.quoteOf && `${shared === item ? "" : "repostOf."}quoteOf.author`
      ].filter(Boolean);
      const isNamed =
        shared.isDeleted ||
        owners.every((owner) => template.includes(`{{text:${owner}.name}}`));
      if (isNamed && unnamed.delete(key)) delete rowTemplates[key];
      if (!isNamed) {
        if (rowTemplates[key]) continue;
        unnamed.add(key);
      }
      const normalized = template.replace(/_r_[0-9a-z]+_/g, "");
      if (
        rowTemplates[key] &&
        rowTemplates[key].replace(/_r_[0-9a-z]+_/g, "") !== normalized
      ) {
        const before = rowTemplates[key].replace(/_r_[0-9a-z]+_/g, "");
        let at = 0;
        while (at < before.length && before[at] === normalized[at]) at++;
        problems.push(
          `shape conflict ${key}\n    ${before.slice(at - 120, at + 120)}\n    ${normalized.slice(at - 120, at + 120)}`
        );
      }
      rowTemplates[key] ??= template;
    }
    for (const key of unnamed)
      problems.push(`${key}: the shared post does not name its author`);
    // Action buttons title themselves with the count ("3 comments") or, at
    // zero, with the action ("Comment"): one token, both texts per field.
    const actionTitles = {};
    const titleTokens = (html) =>
      html.replace(
        /(<button aria-label="([^"]*)"[^>]*? title=")([^"]*\{\{stat:([^}]+)\}\}[^"]*)"/g,
        (_, start, label, value, field) => {
          // At zero the title is the action itself, the button's label.
          actionTitles[field] ??= { n: value, z: label };
          return `${start}{{sttl:${field}}}"`;
        }
      );
    for (const key of Object.keys(rowTemplates))
      rowTemplates[key] = titleTokens(rowTemplates[key]);
    const lists = split.lists.map((list, index) => {
      const templates = list.items.map(
        (html, at) =>
          tokenizeItem(
            html,
            { group: marker.groupObjects.get(list.addresses[at]) },
            marker
          ).html
      );
      const differs = templates.findIndex(
        (template) => template !== templates[0]
      );
      if (differs > 0)
        problems.push(`list ${index}: item ${differs} differs from item 0`);
      return {
        html: templates[0],
        source: marker.groupOps.get(list.addresses[0]) ?? null
      };
    });
    const pageTemplate = tokenizeItem(split.page, marker.page, marker, {
      detail: true
    });
    // PHP fills this name in for every profile and post: it has to be the
    // page's own account, not another one the page also asked for.
    const ownName =
      name === "profile"
        ? "{{text:account.name}}"
        : "{{text:post.author.name}}";
    if (!pageTemplate.html.includes(ownName)) {
      throw new Error(
        `${locale} ${name} ${viewport}: no ${ownName} on the page`
      );
    }
    // The route's own handle (the sign-up banner reads it from the URL).
    const routeHandle = path.startsWith("/u/") ? path.slice(3) : null;
    const localeLabels = JSON.parse(
      readFileSync(join(outDir, locale, "labels.json"), "utf8")
    );
    const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    let pageHtml = titleTokens(
      routeHandle
        ? pageTemplate.html.replaceAll(`@${routeHandle}`, "@{{handle:account}}")
        : pageTemplate.html
    )
      .replace(/\b412[^0-9<"]?357\b/g, "{{count:followers}}")
      .replace(/\b23[^0-9<"]?456\b/g, "{{count:posts}}")
      .replace(/\b873\b/g, "{{count:following}}");
    if (localeLabels?.counts?.followers) {
      const flw = esc(localeLabels.counts.followers);
      pageHtml = pageHtml
        .replace(
          new RegExp(`(\\{\\{count:followers\\}\\}\\s*)${flw}`, "g"),
          "$1{{clbl:followers}}"
        )
        .replace(
          new RegExp(
            `(\\{\\{count:followers\\}\\}<\\/span><span[^>]*>)${flw}(<\\/span>)`,
            "g"
          ),
          "$1{{clbl:followers}}$2"
        );
    }
    if (localeLabels?.counts?.posts) {
      const pst = esc(localeLabels.counts.posts);
      pageHtml = pageHtml.replace(
        new RegExp(`(\\{\\{count:posts\\}\\}\\s*)${pst}`, "g"),
        "$1{{clbl:posts}}"
      );
    }
    // Accounts the page shows beside its own data (who to follow): PHP
    // looks them up by handle.
    const extras = {};
    for (const missing of pageTemplate.missing) {
      const handle = missing.startsWith("a")
        ? marker.handles.get(missing.slice(1))
        : null;
      if (handle) extras[missing] = handle;
      else problems.push(`page: unplaced ${missing}`);
    }
    if (split.between.length)
      problems.push(`non-row nodes inside list: ${split.between.length}`);
    const intl = await exportIntl(page);
    const dir = join(outDir, locale);
    mkdirSync(dir, { recursive: true });
    // Store shared CSS once per route-tier (identical across locales) and split
    // row templates per shape key so PHP only reads the rows a page actually needs.
    const cssDir = join(outDir, "css");
    mkdirSync(cssDir, { recursive: true });
    const cssRel = `css/${name}-${viewport}.css`;
    if (!existsSync(join(outDir, cssRel)) || locale === "en") {
      writeFileSync(join(outDir, cssRel), css);
    }
    const rowsDir = join(dir, "rows", `${name}-${viewport}`);
    mkdirSync(rowsDir, { recursive: true });
    const rowFiles = {};
    for (const [key, rowHtml] of Object.entries(rowTemplates)) {
      const hash = createHash("sha1").update(key).digest("hex").slice(0, 12);
      rowFiles[key] = hash;
      writeFileSync(join(rowsDir, `${hash}.html`), rowHtml);
    }
    if (process.env.HEY_CAPTURE_DEBUG)
      writeFileSync(join(dir, `${name}-${viewport}.html`), html);
    writeFileSync(
      join(dir, `${name}-${viewport}.json`),
      `${JSON.stringify({ actionTitles, cssFile: cssRel, detailFrame: DETAIL_POST_FRAME_CLASS, extras, feedRows: name === "profile", homeChrome, lists, page: pageHtml, ...(split.pinned ? { pinned: split.pinned } : {}), problems, rowFiles })}\n`
    );
    if (problems.length) console.log(`  ${problems.join("\n  ")}`);
    writeFileSync(join(dir, "intl.json"), `${JSON.stringify(intl)}\n`);
    if (split.rows.length === 0) {
      throw new Error(`${locale} ${name} ${viewport}: no rows rendered`);
    }
    // Found by their place in React's markup. Missing after a change there,
    // the server showed a translate button on every post, in any language.
    const filled = [pageHtml, ...Object.values(rowTemplates)].join("");
    for (const token of name === "profile" ? ["trslot", "trbio"] : ["trslot"]) {
      if (!filled.includes(`{{${token}:`)) {
        throw new Error(
          `${locale} ${name} ${viewport}: no {{${token}}} (serverViewTemplate.mjs)`
        );
      }
    }
    console.log(`captured ${locale} ${name} ${viewport}: ${html.length} bytes`);
    await context.close();
  };
  const concurrency = Math.max(
    1,
    Number(process.env.HEY_CAPTURE_CONCURRENCY) || 4
  );
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        try {
          await captureOne(job);
        } catch (error) {
          // One more try for a job that hit a slow page; then give up.
          if ((job.retries ?? 0) >= 2) throw error;
          console.warn(
            `  retrying: ${error instanceof Error ? error.message : error}`
          );
          jobs.push({ ...job, retries: (job.retries ?? 0) + 1 });
        }
      }
    })
  );

  writeFileSync(
    join(outDir, "capturedAt.json"),
    `${JSON.stringify({ now })}\n`
  );
  await browser.close();
  server.close();
  // The deploy is dist/: ship the templates with the build they came from.
  cpSync(outDir, join(distDir, "og", "server-view"), { recursive: true });
};

if (isRecord || isCompare) {
  await (isRecord ? record() : capture());
} else {
  try {
    await capture();
  } catch (error) {
    // Without templates PHP keeps its own approximate server view; templates
    // from an older build must not ship with this one.
    rmSync(join(distDir, "og", "server-view"), {
      force: true,
      recursive: true
    });
    console.warn(
      `server view templates skipped: ${error instanceof Error ? error.message : error}`
    );
    process.exit(0);
  }
}
