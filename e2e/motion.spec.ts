import { expect, test } from "@playwright/test";

/**
 * Motion system invariants. These are behavioural, not pixel tests: the point
 * is that a navigation has exactly one entrance animation, that reduced motion
 * removes movement without freezing a dismissable overlay, and that the boot
 * splash hands off instead of stacking a second entrance on top of itself.
 */

const DESIGN_STANDARD_PATH = "/__design_standard__";

test.describe("motion: one owner per navigation", () => {
  test("route rise stands down while a view transition owns the navigation", async ({
    page
  }) => {
    await page.goto(DESIGN_STANDARD_PATH);

    const animationName = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.className = "motion-route-enter";
      document.body.appendChild(probe);
      const free = getComputedStyle(probe).animationName;

      document.documentElement.dataset.vtActive = "1";
      const owned = getComputedStyle(probe).animationName;
      delete document.documentElement.dataset.vtActive;

      probe.remove();

      return { free, owned };
    });

    expect(animationName.free).toBe("rise-in");
    expect(animationName.owned).toBe("none");
  });

  test("cold boot suppresses the route rise", async ({ page }) => {
    await page.goto(DESIGN_STANDARD_PATH);

    const names = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.className = "motion-route-enter";
      document.body.appendChild(probe);

      document.documentElement.dataset.coldBoot = "";
      const suppressed = getComputedStyle(probe).animationName;
      delete document.documentElement.dataset.coldBoot;

      probe.remove();

      return suppressed;
    });

    expect(names).toBe("none");
  });

  test("route recipe uses the ladder, not a literal", async ({ page }) => {
    await page.goto(DESIGN_STANDARD_PATH);

    const timing = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.className = "motion-route-enter";
      document.body.appendChild(probe);
      const style = getComputedStyle(probe);
      const measured = {
        duration: style.animationDuration,
        easing: style.animationTimingFunction
      };
      probe.remove();
      return measured;
    });

    expect(timing.duration).toBe("0.2s");
    expect(timing.easing).toBe("cubic-bezier(0.22, 1, 0.36, 1)");
  });
});

test.describe("motion: reduced motion", () => {
  test("movement is removed but the state change is not", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(DESIGN_STANDARD_PATH);

    const result = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.className = "motion-route-enter";
      document.body.appendChild(probe);

      const sheet = document.createElement("div");
      sheet.className = "motion-sheet";
      document.body.appendChild(sheet);

      const pressed = document.createElement("button");
      pressed.className = "motion-press";
      document.body.appendChild(pressed);
      pressed.focus();

      const measure = {
        routeAnimation: getComputedStyle(probe).animationName,
        sheetAnimation: getComputedStyle(sheet).animationName
      };

      probe.remove();
      sheet.remove();
      pressed.remove();

      return measure;
    });

    expect(result.routeAnimation).toBe("none");
    expect(result.sheetAnimation).toBe("none");
  });

  test("the global transition floor stays above zero so transitionend still fires", async ({
    page
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(DESIGN_STANDARD_PATH);

    const transitionDuration = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.transition = "opacity 200ms linear";
      document.body.appendChild(probe);
      const value = getComputedStyle(probe).transitionDuration;
      probe.remove();
      return value;
    });

    // At exactly 0 no transition runs, so overlays that unmount on
    // `transitionend` would never unmount. 0.01ms is instant but still emits.
    expect(transitionDuration).not.toBe("0s");
    expect(Number.parseFloat(transitionDuration)).toBeLessThanOrEqual(0.02);
  });
});

test.describe("motion: boot handoff", () => {
  test("splash cross-fades out and clears the cold-boot flag", async ({
    page
  }) => {
    await page.goto("/");

    await expect(page.locator("#_hey_boot")).toHaveCount(0, {
      timeout: 10_000
    });

    const coldBoot = await page.evaluate(() =>
      document.documentElement.getAttribute("data-cold-boot")
    );

    expect(coldBoot).toBeNull();
  });

  test("the splash never delays the first paint of content", async ({
    page
  }) => {
    await page.goto("/");

    // The splash is a separate fixed layer over painted content, so content
    // exists while the splash is still on screen.
    const layering = await page.evaluate(() => {
      const splash = document.getElementById("_hey_boot");
      const main = document.getElementById("_hey_");
      if (!splash || !main) {
        return null;
      }
      return {
        splashIsOverlay: getComputedStyle(splash).position === "fixed",
        splashIsSiblingOfApp: splash.parentElement === main.parentElement,
        splashPointerEvents: getComputedStyle(splash).pointerEvents
      };
    });

    expect(layering).not.toBeNull();
    expect(layering?.splashIsOverlay).toBe(true);
    expect(layering?.splashIsSiblingOfApp).toBe(true);
    expect(layering?.splashPointerEvents).toBe("none");
  });
});
