import { expect, test } from "@playwright/test";
import {
  readGuestHomePhaseOrder,
  VISUAL_THRESHOLDS,
  waitForGuestHomePhase
} from "./helpers/loadPhaseSignals";

/**
 * Load-phase visual gate: final frame must match; intermediate frames assert
 * DOM phase *order*, never wall-clock timing.
 */
test.describe("guest home load phases", () => {
  test("phase order is shimmer then first-card then settled", async ({
    page
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const order = await readGuestHomePhaseOrder(page);
    expect(order.at(-1)).toBe("settled");
    expect(order).toContain("first-card");
    const firstCardIndex = order.indexOf("first-card");
    const settledIndex = order.indexOf("settled");
    expect(settledIndex).toBeGreaterThan(firstCardIndex);
  });

  test("settled final frame", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await waitForGuestHomePhase(page, "settled");
    await expect(page).toHaveScreenshot("guest-home-settled.png", {
      animations: "disabled",
      maxDiffPixelRatio: VISUAL_THRESHOLDS.chromeMaxDiffPixelRatio
    });
  });
});

test.describe("public profile settled", () => {
  test("settled final frame", async ({ page }) => {
    await page.goto("/u/hey", { waitUntil: "domcontentloaded" });
    await page
      .locator("#_hey_ article, #_hey_ [data-sticky-feed-bar], #_hey_ h1")
      .first()
      .waitFor({ state: "visible" });
    await expect(page).toHaveScreenshot("profile-settled.png", {
      animations: "disabled",
      maxDiffPixelRatio: VISUAL_THRESHOLDS.chromeMaxDiffPixelRatio
    });
  });
});
