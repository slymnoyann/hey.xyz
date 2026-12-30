import { expect, test } from "@playwright/test";

const previewPath = "/__design_standard__";

const setTheme = async (
  page: import("@playwright/test").Page,
  theme: "light" | "dark"
) => {
  await page.evaluate((nextTheme) => {
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
  }, theme);
};

test.describe("design standard primitives", () => {
  test("light theme gallery", async ({ page }) => {
    await page.goto(previewPath);
    await setTheme(page, "light");
    await page.locator("[data-design-preview]").waitFor({ state: "visible" });
    await expect(page.locator("[data-design-preview]")).toHaveScreenshot(
      "design-standard-light.png"
    );
  });

  test("dark theme gallery", async ({ page }) => {
    await page.goto(previewPath);
    await setTheme(page, "dark");
    await page.locator("[data-design-preview]").waitFor({ state: "visible" });
    await expect(page.locator("[data-design-preview]")).toHaveScreenshot(
      "design-standard-dark.png"
    );
  });

  test("post action previews its accent on hover", async ({ page }) => {
    await page.goto(previewPath);
    await setTheme(page, "light");

    // The row has no inactive "Like": its liked slot ships active, so the
    // inactive action that previews a brand accent on hover is the comment.
    // Scoped to the feed row — the reels section repeats the same labels.
    const row = page.locator("[data-action-preview]");
    await row.waitFor({ state: "visible" });
    const comment = row.getByRole("button", { exact: true, name: "Comment" });
    const liked = row.getByRole("button", { exact: true, name: "Liked" });
    await comment.waitFor({ state: "visible" });

    const toneOf = (button: typeof comment) =>
      button
        .locator("xpath=..")
        .evaluate((node) => getComputedStyle(node).color);

    // The already-active action is the reference for what "on" looks like.
    const activeColor = await toneOf(liked);
    expect(await toneOf(comment)).not.toBe(activeColor);

    // Poll past the 150ms colour transition rather than racing it.
    await comment.hover();
    await expect.poll(() => toneOf(comment)).toBe(activeColor);
  });

  test("hovered action row", async ({ page }) => {
    await page.goto(previewPath);
    await setTheme(page, "light");

    const row = page.locator("[data-action-preview]");
    await row.waitFor({ state: "visible" });
    await row.getByRole("button", { exact: true, name: "Comment" }).hover();

    await expect(row).toHaveScreenshot("post-actions-hover-light.png");
  });

  test("keyboard focus is visible on the primary action", async ({ page }) => {
    await page.goto(previewPath);
    await setTheme(page, "light");

    const button = page.getByRole("button", { name: "Medium" });
    await button.waitFor({ state: "visible" });
    await button.focus();

    const outlineWidth = await button.evaluate(
      (node) => getComputedStyle(node).outlineWidth
    );

    expect(outlineWidth).toBe("2px");
  });
});
