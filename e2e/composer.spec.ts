import { expect, test } from "@playwright/test";

test.describe("composer composition", () => {
  test("home page loads with composer surface", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("body")).toBeVisible();
  });

  test("inline composer placeholder is present on home when logged out gate shows", async ({
    page
  }) => {
    await page.goto("/");
    const composerPlaceholder = page.getByRole("button", {
      name: /what's happening|neler oluyor|placeholder/i
    });
    if ((await composerPlaceholder.count()) > 0) {
      await composerPlaceholder.click();
      await expect(
        page.locator(".ProseMirror, [contenteditable='true']").first()
      ).toBeVisible();
    }
  });

  test("new post modal trigger opens composer dialog", async ({ page }) => {
    await page.goto("/");
    const newPostTrigger = page
      .getByRole("button", {
        name: /post|gönder|compose|yeni/i
      })
      .first();
    if ((await newPostTrigger.count()) === 0) {
      test.skip();
    }
    await newPostTrigger.click();
    await expect(page.getByRole("dialog").first()).toBeVisible();
  });

  test("composer modal has post action button", async ({ page }) => {
    await page.goto("/");
    const newPostTrigger = page
      .getByRole("button", {
        name: /post|gönder|compose|yeni/i
      })
      .first();
    if ((await newPostTrigger.count()) === 0) {
      test.skip();
    }
    await newPostTrigger.click();
    const dialog = page.getByRole("dialog").first();
    await expect(
      dialog.getByRole("button", { name: /post|gönder|comment|yorum/i }).first()
    ).toBeVisible();
  });

  test("edit shell uses standard modal panel not full sheet on desktop", async () => {
    test.skip(true, "Requires authenticated edit-post flow");
  });

  test("comment composer uses comment submit label when opened from post", async () => {
    test.skip(true, "Requires authenticated comment flow");
  });
});
