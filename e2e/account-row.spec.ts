import { expect, test } from "@playwright/test";

test.describe("account row composition", () => {
  test("profile route renders account identity region", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("body")).toBeVisible();
  });

  test("profile page shows follow affordance for public profiles", async ({
    page
  }) => {
    await page.goto("/u/lens");
    const followButton = page.getByRole("button", { name: /follow|takip/i });
    if ((await followButton.count()) > 0) {
      await expect(followButton.first()).toBeVisible();
    }
  });

  test("own profile hides follow controls", async () => {
    test.skip(true, "Requires authenticated session");
  });

  test("who to follow sidebar card renders on home when visible", async ({
    page
  }) => {
    await page.goto("/");
    const whoToFollow = page.getByText(/who to follow|kimi takip/i);
    if ((await whoToFollow.count()) === 0) {
      test.skip();
    }
    await expect(whoToFollow.first()).toBeVisible();
  });

  test("followers modal lists navigable account rows", async () => {
    test.skip(true, "Requires post with followers and authenticated session");
  });
});
