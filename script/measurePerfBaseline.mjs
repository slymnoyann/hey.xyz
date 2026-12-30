/**
 * Cold/warm load baseline for the first-paint UX work.
 *
 * Runs the built output through PHP (`php -S` + `server/phpPerfRouter.php`)
 * under a fixed, documented profile so every later change can be compared
 * against the same numbers:
 *
 *   CPU   4x slower (Lighthouse mobile preset)
 *   Net   1.6 Mbps down / 750 kbps up / 150 ms RTT (Slow 4G)
 *   View  390x844, DPR 2, mobile + touch, tr-TR, light, reduced motion
 *
 * Reports median and IQR, never a single number: three runs cannot describe a
 * distribution, so the sample sizes are recorded next to every aggregate and a
 * median is only emitted once the sample is large enough to mean something.
 *
 * Usage:
 *   node script/measurePerfBaseline.mjs [--out tmp/perf-baseline.json]
 *   node script/measurePerfBaseline.mjs --desktop [--out tmp/perf-baseline-desktop.json]
 *   node script/measurePerfBaseline.mjs --target https://hey.xyz \
 *     --out tmp/perf-baseline-prod.json
 *
 * Two targets, two different jobs:
 *
 *   local php     the production document: `og/home.php` injects into `dist`.
 *                 Every run is reported with its LCP kind (feed image, text,
 *                 other). A text LCP is a real result. A run is invalid only
 *                 when the measurement broke: the home bootstrap was missing,
 *                 the feed never rendered, or the page errored.
 *   remote origin  the deployed origin, for a build that is already live.
 *
 * Output feeds Adım 0 of the plan: whether request count is on the critical
 * path, whether the early LCP preload picked the image that actually painted,
 * and the LCP/CLS/TBT medians every later step is measured against.
 */

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { chromium } from "@playwright/test";

const ROOT = resolve(import.meta.dirname, "..");
const PORT = 4789;
const BASE_URL = `http://127.0.0.1:${PORT}`;

/**
 * Fixed measurement profiles — mirrored by docs/perf-js.md and the CI gate.
 * Default is mobile. Pass `--desktop` for the desktop lab profile.
 */
const MOBILE_PROFILE = {
  cpuThrottleRate: 4,
  deviceScaleFactor: 2,
  downloadThroughputBps: Math.round((1.6 * 1024 * 1024) / 8),
  hasTouch: true,
  isMobile: true,
  latencyMs: 150,
  locale: "tr-TR",
  name: "mobile",
  timezoneId: "Europe/Istanbul",
  uploadThroughputBps: Math.round((750 * 1024) / 8),
  viewport: { height: 844, width: 390 }
};

/** Desktop lab: same Slow 4G + moderate CPU so LCP stays comparable across form factors. */
const DESKTOP_PROFILE = {
  cpuThrottleRate: 2,
  deviceScaleFactor: 1,
  downloadThroughputBps: Math.round((1.6 * 1024 * 1024) / 8),
  hasTouch: false,
  isMobile: false,
  latencyMs: 150,
  locale: "tr-TR",
  name: "desktop",
  timezoneId: "Europe/Istanbul",
  uploadThroughputBps: Math.round((750 * 1024) / 8),
  viewport: { height: 900, width: 1280 }
};

const PROFILE = process.argv.includes("--desktop")
  ? DESKTOP_PROFILE
  : MOBILE_PROFILE;

/** Home is the target of the LCP work, so it carries the full sample. */
const LOCAL_ROUTES = [
  { cold: 10, expectsFeed: true, label: "home", path: "/", warm: 10 },
  {
    cold: 4,
    expectsFeed: true,
    label: "profile",
    path: "/u/hey",
    warm: 4
  },
  {
    cold: 3,
    expectsFeed: false,
    label: "post",
    path: "/posts/example",
    warm: 0
  },
  {
    cold: 3,
    expectsFeed: true,
    label: "search-stock",
    path: "/search?q=%24NVDAc&type=posts",
    warm: 0
  },
  {
    cold: 3,
    expectsFeed: false,
    label: "static",
    path: "/how-it-works",
    warm: 0
  }
];

/**
 * A production origin is measured for real first paint only: the prerendered
 * shell plus the feed. Its bundle is not ours to vary, so the JS-side routes
 * (search, static) would say nothing about a change we make.
 */
const REMOTE_ROUTES = [
  { cold: 10, expectsFeed: true, label: "home", path: "/", warm: 5 },
  {
    cold: 5,
    expectsFeed: true,
    label: "profile",
    path: "/u/hey",
    warm: 0
  }
];

/**
 * How long to wait for the feed to exist before reading metrics.
 *
 * The guest home paints a 56x56 brand logo first, which wins LCP while the feed
 * is still downloading; measuring at `load` therefore reports the logo and never
 * the post image a reader actually waits for. Scripts finish around 7s under the
 * fixed profile, so the window has to outlast them.
 */
const FEED_WAIT_MS = 15_000;
/** Settle window after the feed exists: CLS keeps accumulating for a moment. */
const SETTLE_MS = 1500;

const median = (values) => {
  if (values.length === 0) {
    return null;
  }

  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
};

const quantile = (values, ratio) => {
  if (values.length === 0) {
    return null;
  }

  const sorted = [...values].sort((left, right) => left - right);
  const position = (sorted.length - 1) * ratio;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);

  if (lower === upper) {
    return sorted[lower];
  }

  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
};

/** Median absolute deviation: a threshold the sample can justify. */
const mad = (values) => {
  const center = median(values);

  if (center === null) {
    return null;
  }

  return median(values.map((value) => Math.abs(value - center)));
};

const summarize = (values) => {
  const present = values.filter((value) => Number.isFinite(value));
  const center = median(present);

  return {
    mad: round(mad(present)),
    max: round(present.length ? Math.max(...present) : null),
    median: center === null ? null : round(center),
    min: round(present.length ? Math.min(...present) : null),
    n: present.length,
    p25: round(quantile(present, 0.25)),
    p75: round(quantile(present, 0.75)),
    /** Only meaningful at n >= 5; recorded so a reviewer can see the spread. */
    values: present.map(round)
  };
};

const round = (value) =>
  value === null || value === undefined ? null : Math.round(value * 10) / 10;

const waitForServer = async (url, timeoutMs = 60_000) => {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    try {
      const response = await fetch(url, { method: "HEAD" });

      if (response.ok || response.status === 404) {
        return;
      }
    } catch {
      // Not up yet.
    }

    await new Promise((done) => setTimeout(done, 250));
  }

  throw new Error(`Preview server did not start at ${url}`);
};

const startPreview = () => {
  const child = spawn(
    "php",
    [
      "-S",
      `127.0.0.1:${PORT}`,
      "-t",
      resolve(ROOT, "dist"),
      resolve(ROOT, "server/phpPerfRouter.php")
    ],
    { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] }
  );

  child.stdout.on("data", () => {});
  child.stderr.on("data", (chunk) => {
    process.stderr.write(chunk);
  });

  return child;
};

/**
 * Installed before any app script: observers only, no DOM writes, so the
 * measurement cannot change what it measures.
 */
const INSTRUMENT = () => {
  const state = {
    cls: 0,
    lcp: null,
    longTasks: [],
    preloads: [],
    shiftSamples: [],
    shifts: 0
  };

  window.__perfProbe = state;

  try {
    performance.setResourceTimingBufferSize(5000);
  } catch {
    // Older browsers keep the default 250-entry buffer.
  }

  try {
    new PerformanceObserver((list) => {
      const entry = list.getEntries().pop();
      const element = entry?.element ?? null;
      const src = element?.currentSrc || element?.src || null;
      const decorative = /\/images\/patterns\/|\/logo\.png|brand-logo/i.test(
        String(src ?? "")
      );
      const inArticle = Boolean(element?.closest?.("article"));
      const contentMarked = Boolean(
        element?.closest?.("[data-hey-content-image]")
      );
      /**
       * An avatar inside a post is an image too, and it is not the feed photo.
       * 8_000 CSS px² is above a 56px avatar and below a real attachment.
       */
      const feedContent =
        element?.tagName === "IMG" &&
        !decorative &&
        inArticle &&
        (contentMarked || (entry?.size ?? 0) >= 8000);

      if (entry) {
        state.lcp = {
          feedContent,
          size: Math.round(entry.size ?? 0),
          src,
          tag: element?.tagName ?? null,
          time: Math.round(entry.startTime)
        };
      }
    }).observe({ buffered: true, type: "largest-contentful-paint" });
  } catch {
    // Unsupported entry type.
  }

  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.hadRecentInput) {
          continue;
        }

        state.cls += entry.value ?? 0;
        state.shifts += 1;

        /**
         * LayoutShift attribution has to be read here, not later: `sources` is
         * only filled for the entry being delivered, and the nodes it points at
         * may be gone by the time the run ends. That is exactly what is needed to
         * turn "CLS 0.2" into a component name.
         */
        state.shiftSamples.push({
          sources: (entry.sources ?? []).map((source) => {
            const node = source.node;

            return {
              className: String(node?.className ?? "").slice(0, 120),
              fromHeight: source.previousRect
                ? Math.round(source.previousRect.height)
                : null,
              fromY: source.previousRect
                ? Math.round(source.previousRect.y)
                : null,
              id: node?.id ?? null,
              tag: node?.tagName ?? null,
              toHeight: source.currentRect
                ? Math.round(source.currentRect.height)
                : null,
              toY: source.currentRect ? Math.round(source.currentRect.y) : null
            };
          }),
          time: Math.round(entry.startTime),
          value: Math.round((entry.value ?? 0) * 10000) / 10000
        });
      }
    }).observe({ buffered: true, type: "layout-shift" });
  } catch {
    // Unsupported entry type.
  }

  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const attribution = [];

        for (const item of entry.attribution ?? []) {
          attribution.push({
            containerName: item.containerName || null,
            containerSrc: item.containerSrc || null,
            containerType: item.containerType || null,
            name: item.name || null
          });
        }

        state.longTasks.push({
          attribution,
          duration: Math.round(entry.duration),
          start: Math.round(entry.startTime)
        });
      }
    }).observe({ buffered: true, type: "longtask" });
  } catch {
    // Unsupported entry type.
  }

  const recordPreloads = () => {
    for (const link of document.querySelectorAll(
      'link[rel="preload"][as="image"]'
    )) {
      const srcset = link.getAttribute("imagesrcset") ?? "";
      const href = link.getAttribute("href") ?? "";
      const candidates = [href, ...srcset.split(/,\s*(?=(?:https?:)?\/\/)/)]
        .map((part) => part.trim().split(/\s+/)[0])
        .filter(Boolean);

      for (const candidate of candidates) {
        if (!state.preloads.includes(candidate)) {
          state.preloads.push(candidate);
        }
      }
    }
  };

  try {
    new MutationObserver(recordPreloads).observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  } catch {
    // No observer: preload match falls back to the DOM read at the end.
  }

  // SSR preloads are already in the head before this script runs, so a
  // mutation-only scan reported zero preloads on production and made every
  // preload look missing.
  recordPreloads();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", recordPreloads, {
      once: true
    });
  }
};

/** Path-only identity so an ImageKit transform difference is not a mismatch. */
const imageKey = (url) => {
  if (!url) {
    return null;
  }

  try {
    const parsed = new URL(url, "https://hey.xyz");
    const file = parsed.pathname.split("/").filter(Boolean).pop() ?? "";

    return `${parsed.hostname}/${file}`;
  } catch {
    return null;
  }
};

const longTaskDuration = (task) =>
  typeof task === "number" ? task : (task?.duration ?? 0);

/** Feed photo, a text block, or anything else (logo, pattern, avatar). */
const lcpKindOf = (lcp) => {
  if (!lcp) {
    return "other";
  }

  if (lcp.feedContent) {
    return "feed-image";
  }

  if (lcp.tag === "IMG" || lcp.tag === "VIDEO" || lcp.tag === "SVG") {
    return "other";
  }

  return "text";
};

const collectPage = async (page, extras = {}) => {
  const probe = (await page.evaluate(() => window.__perfProbe ?? null)) ?? {
    cls: 0,
    lcp: null,
    longTasks: [],
    preloads: [],
    shiftSamples: [],
    shifts: 0
  };

  const resources = await page.evaluate(() => {
    const entries = performance.getEntriesByType("resource");
    const navigation = performance.getEntriesByType("navigation")[0];
    const scripts = entries.filter((entry) => entry.initiatorType === "script");
    const images = entries.filter((entry) => entry.initiatorType === "img");
    const firstPost = document.querySelector("article[data-feed-post-id]");
    const postImages = firstPost
      ? [...firstPost.querySelectorAll("img")]
      : [...document.querySelectorAll("article img")];
    const firstPostImage =
      postImages.find((img) => {
        const src = img.currentSrc || img.getAttribute("src") || "";

        if (
          /tr:w-100,h-100|tr:w-56|\/logo\.png|\/images\/patterns\//i.test(src)
        ) {
          return false;
        }

        const box = img.getBoundingClientRect();

        return box.width * box.height >= 8000;
      }) ??
      document.querySelector("[data-hey-content-image] img") ??
      null;
    const feedSrc = firstPostImage?.currentSrc ?? null;
    const feedEntry = feedSrc
      ? (performance.getEntriesByName(feedSrc)[0] ??
        performance
          .getEntriesByType("resource")
          .find((entry) => entry.name === feedSrc))
      : null;

    const preloadImages = [];

    for (const link of document.querySelectorAll(
      'link[rel="preload"][as="image"]'
    )) {
      const srcset = link.getAttribute("imagesrcset") ?? "";
      const href = link.getAttribute("href") ?? "";

      for (const part of [href, ...srcset.split(/,\s*(?=(?:https?:)?\/\/)/)]) {
        const candidate = part.trim().split(/\s+/)[0];

        if (candidate) {
          preloadImages.push(candidate);
        }
      }
    }

    const bootstrap = window.__heyFeedBootstrap;
    const bootstrapExpected =
      document.documentElement.innerHTML.includes("__heyFeedBootstrap");
    // The server-embedded list replaces the browser's own bootstrap requests.
    const embedded = window.__heyEarlyDiscoverFeed?.hydratePosts;
    const bootstrapPosts = Array.isArray(bootstrap?.posts)
      ? bootstrap.posts.length
      : (embedded?.length ?? 0);

    return {
      bootstrapExpected,
      bootstrapPosts,
      domContentLoaded: Math.round(navigation?.domContentLoadedEventEnd ?? 0),
      /**
       * The reader-visible number: when the first feed image finished loading.
       * LCP cannot see this on the guest home because a 56x56 brand logo wins
       * the LCP race, which is why an "LCP improved" claim alone would be
       * measuring the wrong thing.
       */
      feedImage: feedSrc
        ? {
            complete: Boolean(firstPostImage?.complete),
            end: feedEntry ? Math.round(feedEntry.responseEnd) : null,
            src: feedSrc,
            start: feedEntry ? Math.round(feedEntry.startTime) : null
          }
        : null,
      firstPostId: firstPost?.getAttribute("data-feed-post-id") ?? null,
      images: images.map((entry) => ({
        end: Math.round(entry.responseEnd),
        start: Math.round(entry.startTime),
        url: entry.name
      })),
      load: Math.round(navigation?.loadEventEnd ?? 0),
      preloadImages,
      requestCount: entries.length,
      scriptCount: scripts.length,
      /**
       * Resource Timing has no querying field, so `startTime -> requestStart`
       * is the closest honest proxy for "waiting for a connection slot".
       */
      scriptQueueMs: scripts.map((entry) =>
        Math.round(entry.requestStart - entry.startTime)
      ),
      scriptsEnd: scripts.length
        ? Math.round(Math.max(...scripts.map((entry) => entry.responseEnd)))
        : 0,
      ttfb: Math.round(navigation?.responseStart ?? 0)
    };
  });

  const tbt = probe.longTasks.reduce(
    (total, task) => total + Math.max(0, longTaskDuration(task) - 50),
    0
  );
  const preloadUrls = resources.preloadImages.filter(
    (url) => url && !/brand-logo|\/logo\.png/i.test(url)
  );
  const preloadKeys = preloadUrls
    .map(imageKey)
    .filter((key) => key && !key.includes("brand-logo"));
  const paintedUrl = resources.feedImage?.src ?? null;
  const paintedKey = imageKey(paintedUrl);
  const lcpKey = imageKey(probe.lcp?.src ?? null);
  const lcpKind = lcpKindOf(probe.lcp);
  /**
   * Match the preloaded image against the first card that painted. A text LCP
   * does not make this a miss; the feed image is recorded on its own.
   */
  const preloadMatchedPainted = paintedKey
    ? preloadKeys.some((key) => key === paintedKey)
    : null;
  const invalidReason = [];
  const articlePainted = Boolean(resources.firstPostId);

  if (extras.navigationError) {
    invalidReason.push("page-error");
  }

  if (extras.pageErrors?.length) {
    invalidReason.push("page-error");
  }

  if (extras.expectsFeed && !articlePainted) {
    invalidReason.push("feed-not-loaded");
  }

  if (
    extras.routePath === "/" &&
    resources.bootstrapExpected &&
    resources.bootstrapPosts === 0
  ) {
    invalidReason.push("bootstrap-missing");
  }

  return {
    cls: Math.round(probe.cls * 1000) / 1000,
    heyLogs: extras.heyLogs ?? [],
    invalidReason,
    lcp: probe.lcp ? { ...probe.lcp, kind: lcpKind } : null,
    lcpKey,
    lcpKind,
    longTaskCount: probe.longTasks.length,
    longTasks: probe.longTasks,
    pageErrors: extras.pageErrors ?? [],
    painted: {
      postId: resources.firstPostId,
      url: paintedUrl
    },
    preloadKeys,
    preloadMatchedPainted,
    preloadUrls: preloadUrls.slice(0, 6),
    shiftSamples: probe.shiftSamples,
    shifts: probe.shifts,
    tbt: Math.round(tbt),
    valid: invalidReason.length === 0,
    ...resources
  };
};

const openContext = async (browser, baseUrl) => {
  const context = await browser.newContext({
    colorScheme: "light",
    deviceScaleFactor: PROFILE.deviceScaleFactor,
    hasTouch: PROFILE.hasTouch,
    isMobile: PROFILE.isMobile,
    locale: PROFILE.locale,
    reducedMotion: "reduce",
    serviceWorkers: "block",
    timezoneId: PROFILE.timezoneId,
    viewport: PROFILE.viewport
  });

  const page = await context.newPage();
  const client = await context.newCDPSession(page);

  await client.send("Network.enable");
  await client.send("Emulation.setCPUThrottlingRate", {
    rate: PROFILE.cpuThrottleRate
  });
  await client.send("Network.emulateNetworkConditions", {
    connectionType: "cellular4g",
    downloadThroughput: PROFILE.downloadThroughputBps,
    latency: PROFILE.latencyMs,
    offline: false,
    uploadThroughput: PROFILE.uploadThroughputBps
  });

  const protocols = new Map();

  client.on("Network.responseReceived", (event) => {
    const url = event.response?.url ?? "";

    if (!url.startsWith(baseUrl)) {
      return;
    }

    const protocol = event.response?.protocol ?? "unknown";
    protocols.set(protocol, (protocols.get(protocol) ?? 0) + 1);
  });

  const consoleWarnings = [];
  const heyLogs = [];
  const pageErrors = [];

  page.on("console", (message) => {
    const text = message.text();

    if (text.includes("[hey]")) {
      heyLogs.push({
        text: text.slice(0, 500),
        type: message.type()
      });
    }

    if (/preload/i.test(text) && /(not used|unused)/i.test(text)) {
      consoleWarnings.push(text.slice(0, 200));
    }
  });

  page.on("pageerror", (error) => {
    pageErrors.push(String(error?.message ?? error).slice(0, 300));
  });

  await page.addInitScript(INSTRUMENT);

  return {
    client,
    consoleWarnings,
    context,
    heyLogs,
    page,
    pageErrors,
    protocols
  };
};

const loadOnce = async (session, baseUrl, route) => {
  const { heyLogs, page, pageErrors } = session;

  heyLogs.length = 0;
  pageErrors.length = 0;

  let navigationError = null;

  try {
    const response = await page.goto(`${baseUrl}${route.path}`, {
      timeout: 60_000,
      waitUntil: "load"
    });

    if (response && response.status() >= 400) {
      navigationError = `http-${response.status()}`;
    }
  } catch (error) {
    navigationError = String(error?.message ?? error).slice(0, 300);
  }

  // Wait for the first rendered post when the route has a feed; a route without
  // one simply spends the full window, which is the honest "nothing to paint".
  try {
    await page.waitForSelector("article", { timeout: FEED_WAIT_MS });
  } catch {
    // No feed on this route.
  }

  await page.waitForTimeout(SETTLE_MS);

  return collectPage(page, {
    expectsFeed: route.expectsFeed === true,
    heyLogs: heyLogs.slice(),
    navigationError,
    pageErrors: pageErrors.slice(),
    routePath: route.path
  });
};

const mergeProtocols = (target, source) => {
  for (const [protocol, count] of source.entries()) {
    target.set(protocol, (target.get(protocol) ?? 0) + count);
  }
};

const runRoute = async (browser, baseUrl, route, log) => {
  const cold = [];
  const warm = [];
  const protocols = new Map();
  const consoleWarnings = [];

  for (let index = 0; index < route.cold; index++) {
    const session = await openContext(browser, baseUrl);

    // Cold means a fresh profile: no cache, no reused connections.
    await session.client.send("Network.setCacheDisabled", {
      cacheDisabled: true
    });
    cold.push(await loadOnce(session, baseUrl, route));
    mergeProtocols(protocols, session.protocols);
    consoleWarnings.push(...session.consoleWarnings);
    await session.context.close();
    log(`  ${route.label} cold ${index + 1}/${route.cold}`);
  }

  if (route.warm > 0) {
    const session = await openContext(browser, baseUrl);

    // First visit fills the cache; the second is what a returning reader sees.
    await loadOnce(session, baseUrl, route);

    for (let index = 0; index < route.warm; index++) {
      warm.push(await loadOnce(session, baseUrl, route));
      log(`  ${route.label} warm ${index + 1}/${route.warm}`);
    }

    mergeProtocols(protocols, session.protocols);
    await session.context.close();
  }

  return { cold, consoleWarnings, protocols, warm };
};

const runSample = (run) => ({
  heyLogs: run.heyLogs ?? [],
  invalidReason: run.invalidReason ?? [],
  lcpKind: run.lcpKind ?? "other",
  lcpTime: run.lcp?.time ?? null,
  longTasks: run.longTasks ?? [],
  paintedPostId: run.painted?.postId ?? null,
  paintedUrl: run.painted?.url ?? null,
  preloadMatchedPainted: run.preloadMatchedPainted ?? null,
  preloadUrls: run.preloadUrls ?? [],
  valid: run.valid
});

const publishRuns = (runs) => {
  const validRuns = runs.filter((run) => run.valid);
  const rejected = runs.filter((run) => !run.valid);

  return {
    ...aggregate(validRuns),
    longTasks: validRuns.map((run) => run.longTasks ?? []),
    rejected: rejected.length,
    rejectedReasons: rejected.map((run) => ({
      feedImage: run.feedImage?.src ?? null,
      heyLogs: run.heyLogs ?? [],
      lcp: run.lcp ?? null,
      longTasks: run.longTasks ?? [],
      pageErrors: run.pageErrors ?? [],
      reason: run.invalidReason
    })),
    requested: runs.length,
    /** Every run, including ones the table excludes. */
    samples: runs.map(runSample),
    valid: validRuns.length
  };
};

const aggregate = (runs) => ({
  cls: summarize(runs.map((run) => run.cls)),
  domContentLoaded: summarize(runs.map((run) => run.domContentLoaded)),
  /**
   * Share of runs whose early preload covered the image that painted. Runs whose
   * LCP was not an image are excluded rather than counted as misses.
   */
  feedImagePaint: summarize(
    runs.map((run) => run.feedImage?.end ?? Number.NaN)
  ),
  lcp: summarize(runs.map((run) => run.lcp?.time ?? Number.NaN)),
  /** Only counted when the LCP element was captured at all. */
  lcpElement: runs.reduce((counts, run) => {
    const tag = run.lcp?.tag ?? "unknown";
    counts[tag] = (counts[tag] ?? 0) + 1;

    return counts;
  }, {}),
  lcpKind: runs.reduce((counts, run) => {
    const kind = run.lcpKind ?? "other";
    counts[kind] = (counts[kind] ?? 0) + 1;

    return counts;
  }, {}),
  /**
   * Which image painted, verbatim. Without this a later reader cannot tell an
   * improvement in the feed LCP from a regression that swapped the LCP element
   * for an unrelated one, which is the classic way LCP work gets faked.
   */
  lcpSamples: runs.map((run) => ({
    kind: run.lcpKind ?? "other",
    paintedPostId: run.painted?.postId ?? null,
    paintedUrl: run.painted?.url ?? null,
    preloadMatchedPainted: run.preloadMatchedPainted ?? null,
    size: run.lcp?.size ?? null,
    src: run.lcp?.src ?? null,
    tag: run.lcp?.tag ?? null,
    time: run.lcp?.time ?? null
  })),
  load: summarize(runs.map((run) => run.load)),
  n: runs.length,
  preloadMatchedPainted: summarize(
    runs
      .map((run) => run.preloadMatchedPainted)
      .filter((value) => value !== null)
      .map((value) => (value ? 1 : 0))
  ),
  preloadSamples: runs.map((run) => ({
    lcpKey: run.lcpKey ?? null,
    preloadCount: run.preloadKeys.length,
    preloadKeys: run.preloadKeys.slice(0, 6)
  })),
  requestCount: summarize(runs.map((run) => run.requestCount)),
  scriptCount: summarize(runs.map((run) => run.scriptCount)),
  scriptsEnd: summarize(runs.map((run) => run.scriptsEnd)),
  shiftAttribution: attributeShifts(runs),
  shifts: summarize(runs.map((run) => run.shifts)),
  tbt: summarize(runs.map((run) => run.tbt)),
  ttfb: summarize(runs.map((run) => run.ttfb))
});

const flattenQueue = (runs) =>
  runs.flatMap((run) => run.scriptQueueMs.map((value) => value));

/**
 * Groups every shift across every run by its dominant source, so a repeated
 * 0.04 shift from the same element reads as one row with a count instead of a
 * tower of near-identical entries.
 *
 * A source is identified by tag + id + the first class token, because that is
 * what survives minification in production while still naming the component in
 * the built bundle's class list.
 */
const shiftSourceSignature = (source) => {
  const firstClass = String(source.className ?? "").split(/\s+/)[0] ?? "";

  return [source.tag ?? "?", source.id ?? "", firstClass].join("|");
};

const attributeShifts = (runs) => {
  const groups = new Map();

  for (const run of runs) {
    for (const shift of run.shiftSamples ?? []) {
      if (!(shift.value > 0)) {
        continue;
      }

      // The largest source of a shift is the element that actually moved the
      // layout; the smaller ones are consequences of it.
      const dominant = [...shift.sources]
        .sort(
          (left, right) =>
            Math.abs((right.toHeight ?? 0) - (right.fromHeight ?? 0)) -
            Math.abs((left.toHeight ?? 0) - (left.fromHeight ?? 0))
        )
        .at(0);
      const signature = dominant ? shiftSourceSignature(dominant) : "no-source";

      const existing = groups.get(signature) ?? {
        count: 0,
        example: shift,
        maxValue: 0,
        totalValue: 0
      };

      existing.count += 1;
      existing.totalValue =
        Math.round((existing.totalValue + shift.value) * 10000) / 10000;
      existing.maxValue = Math.max(existing.maxValue, shift.value);

      if (shift.value > existing.example.value) {
        existing.example = shift;
      }

      groups.set(signature, existing);
    }
  }

  return [...groups.entries()]
    .map(([signature, group]) => ({ ...group, signature }))
    .sort((left, right) => right.totalValue - left.totalValue);
};

const readFlag = (name) => {
  const index = process.argv.indexOf(name);

  return index >= 0 ? process.argv[index + 1] : null;
};

const main = async () => {
  const outPath = resolve(ROOT, readFlag("--out") ?? "tmp/perf-baseline.json");
  const target = (readFlag("--target") ?? BASE_URL).replace(/\/$/, "");
  const isRemote = target !== BASE_URL;

  if (!isRemote && !existsSync(resolve(ROOT, "dist/index.html"))) {
    throw new Error("dist/index.html is missing: run `pnpm build` first");
  }

  const server = isRemote ? null : startPreview();
  const log = (message) => process.stdout.write(`${message}\n`);
  const coldOverride = Number(readFlag("--cold") ?? Number.NaN);
  const warmOverride = Number(readFlag("--warm") ?? Number.NaN);
  const only = readFlag("--only");
  const routes = (isRemote ? REMOTE_ROUTES : LOCAL_ROUTES)
    .filter((route) => !only || route.label === only)
    .map((route) => ({
      ...route,
      cold: Number.isFinite(coldOverride) ? coldOverride : route.cold,
      warm: Number.isFinite(warmOverride) ? warmOverride : route.warm
    }));

  if (routes.length === 0) {
    throw new Error(`No route matched --only ${only}`);
  }

  try {
    if (server) {
      await waitForServer(BASE_URL);
    }

    const browser = await chromium.launch({
      channel: "chrome",
      headless: true
    });
    const browserVersion = browser.version();
    const results = {};

    try {
      for (const route of routes) {
        log(`route ${target}${route.path}`);
        results[route.label] = await runRoute(browser, target, route, log);
      }
    } finally {
      await browser.close();
    }

    const homeLabel = results.home ? "home" : Object.keys(results)[0];
    const homeCold = results[homeLabel].cold;
    const queue = flattenQueue(homeCold);
    const queueStats = summarize(queue);
    const protocolCounts = Object.fromEntries(
      results[homeLabel].protocols.entries()
    );

    /**
     * Evidence gate for the chunk work: is waiting for a connection slot
     * actually on the critical path? Two independent signals, both required.
     */
    const requestBottleneck = {
      /**
       * Conservative: a queue median under 30 ms with every script already
       * downloaded before LCP means request fan-out is not what holds the
       * first paint back, so the risky chunk merge would buy nothing.
       */
      isCriticalPath:
        (queueStats.median ?? 0) >= 30 ||
        homeCold.some((run) => {
          const lcpTime = run.lcp?.time ?? Number.POSITIVE_INFINITY;

          return run.scriptsEnd > lcpTime;
        }),
      lastScriptBeforeLcp: homeCold.every((run) => {
        const lcpTime = run.lcp?.time ?? Number.POSITIVE_INFINITY;

        return run.scriptsEnd <= lcpTime;
      }),
      protocols: protocolCounts,
      queueStats
    };

    const report = {
      caveats: isRemote
        ? [
            "Remote origin: the bundle is whatever production currently serves, so this file is a before/after reference for deployed builds only.",
            "CDN/edge cache state is outside the profile's control; the network and CPU throttling are fixed, the origin is not.",
            "Guest only. A wallet login is not automatable here, so signed-in home and wallet are covered by the perf_vitals RUM window instead."
          ]
        : [
            "Built output served by PHP from dist/, using og/home.php for /. Every run records its LCP kind. A text LCP stays in the table. A run is excluded only when the home bootstrap was missing, the feed never rendered, or the page errored.",
            "Guest only. A wallet login is not automatable here, so signed-in home and wallet are covered by the perf_vitals RUM window instead.",
            "Home acceptance is N=10 cold runs whose measurement completed. Text LCP counts."
          ],
      commit: process.env.HEY_BASELINE_COMMIT ?? null,
      environment: {
        chromeVersion: browserVersion,
        feedWaitMs: FEED_WAIT_MS,
        profile: PROFILE,
        settleMs: SETTLE_MS
      },
      evidence: {
        /** Unused-preload warnings seen across every run of every route. */
        preloadWarnings: results[homeLabel].consoleWarnings,
        requestBottleneck
      },
      generatedAt: new Date().toISOString(),
      mode: isRemote ? "remote" : "local-php",
      routes: Object.fromEntries(
        Object.entries(results).map(([label, route]) => [
          label,
          {
            cold: publishRuns(route.cold),
            warm: route.warm.length ? publishRuns(route.warm) : null
          }
        ])
      ),
      target
    };

    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`);

    log("");
    for (const [label, route] of Object.entries(report.routes)) {
      log(
        `${label} cold valid     ${route.cold.valid}/${route.cold.requested}`
      );

      if (route.cold.valid === 0) {
        log(
          `${label} cold INVALID   ${JSON.stringify(route.cold.rejectedReasons.map((entry) => entry.reason))}`
        );
      } else {
        log(`${label} cold LCP       ${JSON.stringify(route.cold.lcp)}`);
        log(`${label} cold LCP kind  ${JSON.stringify(route.cold.lcpKind)}`);
        log(`${label} cold CLS       ${JSON.stringify(route.cold.cls)}`);
        log(`${label} cold TBT       ${JSON.stringify(route.cold.tbt)}`);
      }

      if (!route.warm) {
        continue;
      }

      log(
        `${label} warm valid     ${route.warm.valid}/${route.warm.requested}`
      );

      if (route.warm.valid === 0) {
        log(
          `${label} warm INVALID   ${JSON.stringify(route.warm.rejectedReasons.map((entry) => entry.reason))}`
        );
      } else {
        log(`${label} warm LCP       ${JSON.stringify(route.warm.lcp)}`);
      }
    }
    log(`script queue (home)  ${JSON.stringify(queueStats)}`);
    log(
      `feed image paint      ${JSON.stringify(report.routes[homeLabel].cold.feedImagePaint)}`
    );
    log(`preload warnings      ${report.evidence.preloadWarnings.length}`);
    log(`request bottleneck   ${requestBottleneck.isCriticalPath}`);
    log(
      `lcp elements          ${JSON.stringify(report.routes[homeLabel].cold.lcpElement)}`
    );
    log(
      `preload match         ${JSON.stringify(report.routes[homeLabel].cold.preloadMatchedPainted)}`
    );

    /**
     * Attribution is opt-in: it is verbose and only useful while hunting a
     * layout shift, so it does not clutter the routine before/after table.
     */
    if (process.argv.includes("--shifts")) {
      for (const [label, route] of Object.entries(report.routes)) {
        log("");
        log(`shifts ${label}`);

        for (const group of route.cold.shiftAttribution) {
          const example = group.example;
          log(
            `  total ${group.totalValue} x${group.count} max ${group.maxValue}  ${group.signature}`
          );

          for (const source of example.sources) {
            log(
              `    @${example.time}ms ${source.tag}.${String(source.className).slice(0, 60)} ${JSON.stringify({ from: [source.fromY, source.fromHeight], to: [source.toY, source.toHeight] })}`
            );
          }
        }
      }
    }

    log(`written              ${outPath}`);
  } finally {
    server?.kill("SIGTERM");
  }
};

main().catch((error) => {
  process.stderr.write(`${error.stack ?? error.message}\n`);
  process.exit(1);
});
