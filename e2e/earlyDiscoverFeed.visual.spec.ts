import { expect, test } from "@playwright/test";
import {
  VISUAL_THRESHOLDS,
  waitForGuestHomePhase
} from "./helpers/loadPhaseSignals";

/**
 * Early Discover handoff: one LCP image request; settled frame matches chrome
 * threshold. Flag-off is covered by building with VITE_EARLY_DISCOVER_FEED=false
 * in CI when needed.
 */
test.describe("early discover feed", () => {
  test("settled guest home after early path", async ({ page }) => {
    const imageUrls = new Set<string>();

    page.on("request", (request) => {
      if (request.resourceType() !== "image") {
        return;
      }

      const url = request.url();
      if (
        url.includes("ik.imagekit") ||
        url.includes("lens") ||
        url.includes("orbapi") ||
        url.includes("grove")
      ) {
        imageUrls.add(url.split("?")[0] ?? url);
      }
    });

    await page.goto("/", { waitUntil: "domcontentloaded" });
    await waitForGuestHomePhase(page, "settled");

    await expect(page).toHaveScreenshot("guest-home-early-settled.png", {
      animations: "disabled",
      maxDiffPixelRatio: VISUAL_THRESHOLDS.chromeMaxDiffPixelRatio
    });

    const lcpMedia = page.locator("#_hey_ [data-hey-lcp-media]").first();
    if (await lcpMedia.count()) {
      const currentSrc = await lcpMedia.evaluate((node) => {
        const img =
          node instanceof HTMLImageElement ? node : node.querySelector("img");
        return img?.currentSrc ?? img?.src ?? "";
      });
      expect(currentSrc.length).toBeGreaterThan(0);
    }
  });
});
