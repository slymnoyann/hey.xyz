import type { Page } from "@playwright/test";

/** DOM/state signals for load-phase screenshots — never fixed timeouts. */
export const LOAD_PHASE = {
  firstCard:
    "#_hey_ article.feed-post-card-visual, #_hey_ article.feed-post-card-performance, #_hey_ [data-hey-lcp-media]",
  settledSplashGone: "#_hey_boot",
  shimmer: "#_hey_ [aria-busy='true']",
  stickyBar: "#_hey_ [data-sticky-feed-bar]"
} as const;

export type GuestHomePhase = "first-card" | "settled" | "shimmer";

export const waitForGuestHomePhase = async (
  page: Page,
  phase: GuestHomePhase
): Promise<void> => {
  if (phase === "shimmer") {
    await page
      .locator(LOAD_PHASE.shimmer)
      .first()
      .waitFor({ state: "visible" });
    return;
  }

  if (phase === "first-card") {
    await page
      .locator(LOAD_PHASE.firstCard)
      .first()
      .waitFor({ state: "visible" });
    return;
  }

  await page
    .locator(LOAD_PHASE.firstCard)
    .first()
    .waitFor({ state: "visible" });
  await page
    .locator(LOAD_PHASE.settledSplashGone)
    .waitFor({ state: "detached" })
    .catch(() => undefined);
  await page
    .locator("html[data-cold-boot]")
    .waitFor({ state: "detached" })
    .catch(() => undefined);
};

export const readGuestHomePhaseOrder = async (
  page: Page
): Promise<GuestHomePhase[]> => {
  const order: GuestHomePhase[] = [];
  const shimmer = page.locator(LOAD_PHASE.shimmer).first();
  const card = page.locator(LOAD_PHASE.firstCard).first();

  if (await shimmer.isVisible().catch(() => false)) {
    order.push("shimmer");
  }

  await card.waitFor({ state: "visible" });
  order.push("first-card");
  await waitForGuestHomePhase(page, "settled");
  order.push("settled");

  return order;
};

/** Media regions use a looser pixel ratio as an SSIM stand-in until a true SSIM helper lands. */
export const VISUAL_THRESHOLDS = {
  chromeMaxDiffPixelRatio: 0.02,
  mediaMaxDiffPixelRatio: 0.08
} as const;
