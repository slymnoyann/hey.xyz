#!/usr/bin/env node
/**
 * Fast per-page load sweep over the built output (`vite preview`).
 *
 * This is a relative-comparison tool, not the acceptance gate. `perf:baseline`
 * is the gate and runs under the fixed throttled profile; this script runs
 * unthrottled and visits each route once, so it answers one question cheaply:
 * which page pulls how much, and where does that page's JS actually go.
 *
 * Usage:
 *   node script/sweepAllPages.mjs [--out tmp/perf-sweep.json]
 *
 * Requires a prior `vite build` (a `dist/` folder).
 */

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { chromium } from "@playwright/test";

const ROOT = resolve(import.meta.dirname, "..");
const PORT = 4791;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const SETTLE_MS = 1500;

/**
 * Exhaustive route list, mirroring `e2e/prodSmoke.spec.ts`. Params are public
 * data so a guest boots the chunk; wallet-gated routes render their own gate.
 * `/posts/:slug` is discovered from the home feed below and substituted in.
 */
const ROUTES = [
  "/",
  "/search",
  "/my-community",
  "/community",
  "/bookmarks",
  "/connect",
  "/wallet",
  "/bridge",
  "/stock",
  "/notifications",
  "/u/hey",
  "/u/hey/followers",
  "/u/hey/following",
  "/account/0x915f7e5b047d5f967bfe2f34e183369578dc9eb6",
  "/g/0xEC49Ec8BA687d3Bc20930466Fb0943D60F63fb4F",
  "/g/0xEC49Ec8BA687d3Bc20930466Fb0943D60F63fb4F/members",
  "/g/0xEC49Ec8BA687d3Bc20930466Fb0943D60F63fb4F/managers",
  "/g/0xEC49Ec8BA687d3Bc20930466Fb0943D60F63fb4F/settings",
  "/settings",
  "/settings/personalize",
  "/settings/monetize",
  "/settings/blocked",
  "/settings/muted-words",
  "/settings/developer",
  "/settings/language",
  "/settings/notifications",
  "/settings/referral",
  "/settings/manager",
  "/settings/sessions",
  "/settings/username",
  "/support",
  "/how-it-works",
  "/developer",
  "/social-payment",
  "/social-payment/leaderboard",
  "/leaderboard",
  "/user-rewards",
  "/premium",
  "/terms",
  "/privacy",
  "/guidelines",
  "/embed",
  "/bot",
  "/copyright"
];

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
    process.execPath,
    [
      resolve(ROOT, "node_modules/vite/bin/vite.js"),
      "preview",
      "--host",
      "127.0.0.1",
      "--port",
      String(PORT),
      "--strictPort"
    ],
    { cwd: ROOT, stdio: "ignore" }
  );

  return child;
};

/**
 * Installed before any app script: records, from navigation start, when the
 * route shell (`main#_hey_`) first paints and the Suspense loader is gone.
 */
const RENDER_INSTRUMENT = () => {
  const mark = () => {
    const main = document.querySelector("main#_hey_");
    const loader = document.querySelector('output[aria-label="Logo"]');

    if (main && !loader && window.__heyMainPaintTime === undefined) {
      window.__heyMainPaintTime = Math.round(performance.now());
    }
  };

  try {
    new MutationObserver(mark).observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  } catch {
    // No observer: fall back to the end-of-load read below.
  }
};

/** Reads navigation + resource timings and the heaviest scripts off the page. */
const collectPage = async (page, path) => {
  const metrics = await page.evaluate(() => {
    const navigation = performance.getEntriesByType("navigation")[0];
    const resources = performance.getEntriesByType("resource");
    const scripts = resources.filter(
      (entry) => entry.initiatorType === "script"
    );
    const transferTotal = resources.reduce(
      (total, entry) => total + (entry.transferSize || 0),
      0
    );

    const topScripts = scripts
      .map((entry) => ({
        name: entry.name.split("/").pop(),
        transfer: entry.transferSize || 0
      }))
      .sort((left, right) => right.transfer - left.transfer)
      .slice(0, 5);

    // Fallback read in case the observer missed the first paint.
    const main = document.querySelector("main#_hey_");
    const loader = document.querySelector('output[aria-label="Logo"]');
    const renderMs =
      window.__heyMainPaintTime ??
      (main && !loader ? Math.round(performance.now()) : null);

    return {
      domContentLoaded: Math.round(navigation?.domContentLoadedEventEnd ?? 0),
      load: Math.round(navigation?.loadEventEnd ?? 0),
      renderMs,
      requestCount: resources.length,
      scriptCount: scripts.length,
      topScripts,
      transferTotal,
      ttfb: Math.round(navigation?.responseStart ?? 0)
    };
  });

  return { metrics, path };
};

const discoverPostSlug = async (page) => {
  try {
    await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector('article a[href^="/posts/"]', {
      timeout: 10_000
    });
    const href = await page
      .locator('article a[href^="/posts/"]')
      .first()
      .getAttribute("href");

    return href ?? null;
  } catch {
    return null;
  }
};

const main = async () => {
  const outPath = resolve(
    ROOT,
    process.argv.includes("--out")
      ? process.argv[process.argv.indexOf("--out") + 1]
      : "tmp/perf-sweep.json"
  );

  if (!existsSync(resolve(ROOT, "dist/index.html"))) {
    throw new Error("dist/index.html is missing: run `vite build` first");
  }

  const server = startPreview();
  const log = (message) => process.stdout.write(`${message}\n`);

  try {
    await waitForServer(BASE_URL);

    const browser = await chromium.launch({
      channel: "chrome",
      headless: true
    });
    const context = await browser.newContext({
      colorScheme: "light",
      deviceScaleFactor: 2,
      hasTouch: true,
      isMobile: true,
      locale: "tr-TR",
      reducedMotion: "reduce",
      serviceWorkers: "block",
      timezoneId: "Europe/Istanbul",
      viewport: { height: 844, width: 390 }
    });
    const page = await context.newPage();
    await page.addInitScript(RENDER_INSTRUMENT);

    try {
      const postSlug = await discoverPostSlug(page);
      const routes = [...ROUTES];

      if (postSlug) {
        routes.splice(routes.indexOf("/u/hey") + 1, 0, postSlug);
      }

      const results = [];

      for (const path of routes) {
        await page.goto(`${BASE_URL}${path}`, {
          timeout: 30_000,
          waitUntil: "load"
        });
        await page.waitForTimeout(SETTLE_MS);

        const { metrics } = await collectPage(page, path);

        const row = {
          domContentLoaded: metrics.domContentLoaded,
          load: metrics.load,
          path,
          renderMs: metrics.renderMs,
          requestCount: metrics.requestCount,
          scriptCount: metrics.scriptCount,
          topScripts: metrics.topScripts,
          transferKb: round(metrics.transferTotal / 1024),
          ttfb: metrics.ttfb
        };

        results.push(row);
        log(
          `${row.renderMs === null ? "----" : String(row.renderMs).padStart(5)} ms  ` +
            `req ${String(row.requestCount).padStart(3)}  ` +
            `script ${String(row.scriptCount).padStart(3)}  ` +
            `${String(row.transferKb).padStart(8)} KB  ${path}`
        );
      }

      const report = {
        generatedAt: new Date().toISOString(),
        mode: "fast-sweep-unthrottled",
        note: "Relative comparison only. The acceptance gate is `pnpm perf:baseline` under the throttled profile.",
        rows: results,
        target: BASE_URL
      };

      mkdirSync(dirname(outPath), { recursive: true });
      writeFileSync(outPath, `${JSON.stringify(report, null, 2)}\n`);
      log(`\nwritten ${outPath}`);
    } finally {
      await browser.close();
    }
  } finally {
    server.kill("SIGTERM");
  }
};

main().catch((error) => {
  process.stderr.write(`${error.stack ?? error.message}\n`);
  process.exit(1);
});
