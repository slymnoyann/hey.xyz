import { expect, test } from "@playwright/test";

const previewPath = "/__surface_layers__";

const setTheme = async (
  page: import("@playwright/test").Page,
  theme: "light" | "dark"
) => {
  await page.evaluate((nextTheme) => {
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
  }, theme);
};

test.describe("surface layer visuals", () => {
  test("light theme layers", async ({ page }) => {
    await page.goto(previewPath);
    await setTheme(page, "light");
    await page.locator("[data-surface-preview]").waitFor({ state: "visible" });
    await expect(page.locator("[data-surface-preview]")).toHaveScreenshot(
      "surface-layers-light.png"
    );
  });

  test("dark theme layers", async ({ page }) => {
    await page.goto(previewPath);
    await setTheme(page, "dark");
    await page.locator("[data-surface-preview]").waitFor({ state: "visible" });
    await expect(page.locator("[data-surface-preview]")).toHaveScreenshot(
      "surface-layers-dark.png"
    );
  });

  test("sticky header band", async ({ page }) => {
    await page.goto(previewPath);
    await setTheme(page, "light");
    await page.locator("[data-sticky-feed-bar]").waitFor({ state: "visible" });
    await expect(page.locator("[data-sticky-feed-bar]")).toHaveScreenshot(
      "sticky-feed-bar-light.png"
    );
  });

  test("navigation rail chrome", async ({ page }) => {
    await page.goto(previewPath);
    await setTheme(page, "light");
    await page
      .getByRole("complementary", { name: "Navigation rail preview" })
      .waitFor({
        state: "visible"
      });
    await expect(
      page.getByRole("complementary", { name: "Navigation rail preview" })
    ).toHaveScreenshot("nav-rail-light.png");
  });

  test("bottom navigation chrome", async ({ page }) => {
    await page.goto(previewPath);
    await setTheme(page, "light");
    await page
      .getByRole("navigation", { name: "Bottom navigation preview" })
      .waitFor({
        state: "visible"
      });
    await expect(
      page.getByRole("navigation", { name: "Bottom navigation preview" })
    ).toHaveScreenshot("bottom-nav-light.png");
  });
});
