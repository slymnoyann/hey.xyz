import { expect, test } from "@playwright/test";

/**
 * Every lazy route in `src/routes.tsx`, as a guest.
 *
 * This exists because the failure mode the chunk work can introduce is not a
 * broken layout — it is `TypeError: e is not a function` when two chunks
 * evaluate in the wrong order, which only shows up when a route's own chunk is
 * the one that loads first. A handful of pages would miss exactly that, so the
 * list is exhaustive on purpose; keep it in step when a route is added.
 *
 * Params use public data so the page boots without a session. A route that needs
 * a wallet renders its own gate — that still exercises the chunk.
 */
const LAZY_ROUTES = [
  "/",
  "/posts/example",
  "/explore",
  "/search",
  "/groups",
  "/my-community",
  "/community",
  "/bookmarks",
  "/connect",
  "/wallet",
  "/bridge",
  "/bridge/base",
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
  "/g/0xEC49Ec8BA687d3Bc20930466Fb0943D60F63fb4F/settings/personalize",
  "/g/0xEC49Ec8BA687d3Bc20930466Fb0943D60F63fb4F/settings/monetize",
  "/g/0xEC49Ec8BA687d3Bc20930466Fb0943D60F63fb4F/settings/rules",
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
  "/Developer",
  "/social-payment",
  "/social-payment/leaderboard",
  "/leaderboard",
  "/user-rewards",
  "/premium",
  "/terms",
  "/privacy",
  "/guidelines",
  "/embed",
  "/copyright",
  "/this-route-does-not-exist"
];

/** Errors that mean the bundle itself broke, as opposed to a failed fetch. */
const FATAL_PATTERNS = [
  /is not a (function|constructor)/i,
  /before initialization/i,
  /Cannot read propert/i,
  /ChunkLoadError/i,
  /Failed to fetch dynamically imported module/i,
  /Minified React error/i
];

const collectErrors = (page: import("@playwright/test").Page) => {
  const errors: string[] = [];

  page.on("pageerror", (error) => {
    errors.push(error.message);
  });
  // Errors caught by an error boundary never reach `pageerror`.
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });

  return errors;
};

test.describe("production bundle boots", () => {
  test("every lazy route loads without a runtime error", async ({ page }) => {
    const errors = collectErrors(page);
    const failures: string[] = [];

    for (const route of LAZY_ROUTES) {
      errors.length = 0;

      // `domcontentloaded` is enough: the assertion is that the route's chunk
      // evaluated, not that its data arrived.
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(400);

      const overlay = await page.locator("vite-error-overlay").count();
      const fatal = errors.filter((message) =>
        FATAL_PATTERNS.some((pattern) => pattern.test(message))
      );

      if (overlay > 0 || fatal.length > 0) {
        failures.push(
          `${route}: overlay=${overlay} errors=${JSON.stringify(fatal.slice(0, 2))}`
        );
      }
    }

    expect(failures).toEqual([]);
  });

  // The route walk leaves after 400 ms, before the feed chunks evaluate.
  for (const route of ["/", "/posts/example"]) {
    test(`${route} paints its posts`, async ({ page }) => {
      const errors = collectErrors(page);

      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect
        .poll(() => page.locator("article").count(), { timeout: 30_000 })
        .toBeGreaterThan(2);

      expect(
        errors.filter((message) =>
          FATAL_PATTERNS.some((pattern) => pattern.test(message))
        )
      ).toEqual([]);
    });
  }

  // A group feed once kept loading pages with nobody scrolling: three requests
  // a second until the whole community was in memory.
  test("a group feed loads while scrolling and rests when idle", async ({
    page
  }) => {
    let feedRequests = 0;

    page.on("request", (request) => {
      if (/"operationName":"Posts/.test(request.postData() ?? "")) {
        feedRequests += 1;
      }
    });

    const scroll = async (steps: number) => {
      for (let step = 0; step < steps; step += 1) {
        await page.evaluate(() => {
          document.querySelector(".main-scroll-column")?.scrollBy(0, 400);
        });
        await page.waitForTimeout(400);
      }
    };

    // The project's device sets a desktop viewport; the loop needs a phone's.
    await page.setViewportSize({ height: 844, width: 390 });
    await page.goto("/g/0x4be5b4519814a57e6f9aafc6afbb37eaeee35aa3", {
      waitUntil: "domcontentloaded"
    });
    await expect
      .poll(() => page.locator("article").count(), { timeout: 30_000 })
      .toBeGreaterThan(2);

    // Scrolling a list that is still settling does not bring the loop out.
    await page.waitForTimeout(5000);
    const atOpen = feedRequests;
    await scroll(9);
    await page.waitForTimeout(3000);
    const atRest = feedRequests;
    await page.waitForTimeout(6000);

    expect(atRest).toBeGreaterThan(atOpen);
    expect(feedRequests).toBe(atRest);

    await scroll(20);
    await page.waitForTimeout(2000);
    expect(feedRequests).toBeGreaterThan(atRest);
  });

  test("lazy surfaces open and close without a runtime error", async ({
    page
  }) => {
    const errors = collectErrors(page);

    await page.goto("/", { waitUntil: "domcontentloaded" });

    // Composer is its own lazy chunk and the heaviest one in the app.
    const composerButton = page
      .getByRole("button", { name: /gönderi oluştur|create post/i })
      .first();

    if ((await composerButton.count()) > 0) {
      await composerButton.click();
      await page.keyboard.press("Escape");
    }

    // A post detail mounts the comment feed, the quote list, and the stats
    // modals — three lazy chunks that only exist on this route.
    await page.goto("/posts/1", { waitUntil: "domcontentloaded" });

    expect(
      errors.filter((message) =>
        FATAL_PATTERNS.some((pattern) => pattern.test(message))
      )
    ).toEqual([]);
  });
});
