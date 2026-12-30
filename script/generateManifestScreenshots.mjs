#!/usr/bin/env node
/**
 * Captures the web app manifest's `screenshots` from the live site into
 * `public/screenshots/`.
 *
 * Android Chrome shows the richer install sheet, with these images, only when
 * the manifest lists at least one narrow (phone) screenshot; desktop Chrome
 * uses the wide one. The pages are the stock list and communities: both are
 * Hey's own content, not other people's posts.
 *
 * Run by hand after a visible redesign of those pages:
 *   node script/generateManifestScreenshots.mjs
 */
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public/screenshots");
const SITE = "https://hey.xyz";
/**
 * The server answers "HeadlessChrome" like a crawler, with the plain prerender
 * page, so the capture presents itself as an ordinary browser.
 */
const USER_AGENTS = {
  narrow:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  wide: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
};

/** Sizes must match the `sizes` entries in public/manifest.webmanifest. */
const SHOTS = [
  { file: "stock-narrow.png", height: 844, path: "/stock", width: 390 },
  { file: "community-narrow.png", height: 844, path: "/community", width: 390 },
  { file: "stock-wide.png", height: 800, path: "/stock", width: 1280 }
];

mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();

try {
  for (const shot of SHOTS) {
    const page = await browser.newPage({
      colorScheme: "light",
      locale: "en-US",
      userAgent: shot.width < 768 ? USER_AGENTS.narrow : USER_AGENTS.wide,
      viewport: { height: shot.height, width: shot.width }
    });

    await page.goto(`${SITE}${shot.path}`, { waitUntil: "networkidle" });
    // The seasonal snow would date the install sheet; it is not part of the app.
    await page.addStyleTag({
      content: ".hey-snowfall { display: none !important; }"
    });
    // Wait for the app to take over from the crawler text and for late images.
    await page.waitForFunction(
      () =>
        !document.documentElement.hasAttribute("data-cold-boot") &&
        [...document.querySelectorAll(".hey-pr")].every(
          (element) => getComputedStyle(element).display === "none"
        )
    );
    await page.waitForTimeout(4000);
    await page.screenshot({ path: join(outDir, shot.file) });
    await page.close();
    console.log(`wrote public/screenshots/${shot.file}`);
  }
} finally {
  await browser.close();
}
