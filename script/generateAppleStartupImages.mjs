#!/usr/bin/env node
/**
 * Writes the iPhone launch images (`apple-touch-startup-image`) into
 * `public/splash/` and prints the matching <link> tags for index.html.
 *
 * Installed to the Home Screen, iOS shows a launch image while the web app
 * starts. Without one it shows a blank white screen, which in dark mode flashes
 * before the app's own boot splash. Each image copies that boot splash: the
 * page canvas colour with the 56px logo in the middle, so launch and boot read
 * as one screen.
 *
 * Run by hand when the logo, the canvas colours or the device list change:
 *   node script/generateAppleStartupImages.mjs
 */
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public/splash");

/** Same canvas colours as the boot splash in index.html. */
const THEMES = {
  dark: "#0f0f12",
  light: "#f2f2f7"
};

/** Boot splash logo size in CSS pixels (index.html `#_hey_boot`). */
const LOGO_CSS_PX = 56;

/** iPhone screens in CSS pixels, portrait, with their pixel ratio. */
const DEVICES = [
  { dpr: 3, height: 956, width: 440 }, // 16 Pro Max
  { dpr: 3, height: 932, width: 430 }, // 14 Pro Max, 15 Plus/Pro Max, 16 Plus
  { dpr: 3, height: 926, width: 428 }, // 12/13 Pro Max, 14 Plus
  { dpr: 3, height: 874, width: 402 }, // 16 Pro
  { dpr: 3, height: 852, width: 393 }, // 14 Pro, 15, 15 Pro, 16
  { dpr: 3, height: 844, width: 390 }, // 12, 13, 14
  { dpr: 3, height: 896, width: 414 }, // XS Max, 11 Pro Max
  { dpr: 2, height: 896, width: 414 }, // XR, 11
  { dpr: 3, height: 812, width: 375 }, // X, XS, 11 Pro, 12/13 mini
  { dpr: 2, height: 667, width: 375 } // SE 2nd/3rd gen, 8
];

const logo = `data:image/png;base64,${readFileSync(
  join(root, "public/logo-boot.png")
).toString("base64")}`;

const fileName = ({ dpr, height, width }, theme) =>
  `apple-splash-${width * dpr}x${height * dpr}-${theme}.png`;

mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const links = [];

try {
  for (const device of DEVICES) {
    const page = await browser.newPage({
      deviceScaleFactor: device.dpr,
      viewport: { height: device.height, width: device.width }
    });

    for (const [theme, background] of Object.entries(THEMES)) {
      await page.setContent(
        `<html><body style="margin:0;height:100vh;display:grid;place-items:center;background:${background}"><img src="${logo}" width="${LOGO_CSS_PX}" height="${LOGO_CSS_PX}" alt=""></body></html>`
      );
      await page.locator("img").evaluate((img) => img.decode());
      await page.screenshot({
        path: join(outDir, fileName(device, theme))
      });

      links.push(
        `    <link rel="apple-touch-startup-image" href="/splash/${fileName(device, theme)}" media="(device-width: ${device.width}px) and (device-height: ${device.height}px) and (-webkit-device-pixel-ratio: ${device.dpr}) and (orientation: portrait) and (prefers-color-scheme: ${theme})">`
      );
    }

    await page.close();
  }
} finally {
  await browser.close();
}

console.log(links.join("\n"));
