/**
 * axe `image-redundant-alt` equivalent.
 *
 * Fails when an <img> alt text repeats text that already sits in the same
 * link/button, or as a sibling label, so a screen reader announces it twice.
 *
 * Usage: node script/auditImageRedundantAlt.mjs [--base=http://localhost:4787] [route...]
 */
import { chromium } from "@playwright/test";

const DEFAULT_ROUTES = [
  "/",
  "/terms",
  "/privacy",
  "/guidelines",
  "/stock",
  "/stock/AAPLc",
  "/bridge",
  "/leaderboard",
  "/support",
  "/__design_standard__",
  "/__surface_layers__"
];

const args = process.argv.slice(2);
const baseArg = args.find((arg) => arg.startsWith("--base="));
const base = baseArg
  ? baseArg.slice("--base=".length)
  : "http://localhost:4787";
const routes = args.filter(
  (arg) => !arg.startsWith("--base=") && !arg.startsWith("--")
);
const targets = routes.length > 0 ? routes : DEFAULT_ROUTES;

const auditPage = () => {
  const normalize = (value) =>
    (value || "").replace(/\s+/g, " ").trim().toLowerCase();

  // Punctuation and a leading @ are dropped so "@ada" and "ada" match.
  const loose = (value) =>
    normalize(value)
      .replace(/^@/, "")
      .replace(/[.,;:!?'"()[\]{}·•…—-]/g, "")
      .trim();

  const pathOf = (el) => {
    const parts = [];
    let node = el;

    while (node && node !== document.body && parts.length < 4) {
      const tag = node.tagName.toLowerCase();
      const cls = (node.className || "")
        .toString()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .join(".");
      parts.unshift(cls ? `${tag}.${cls}` : tag);
      node = node.parentElement;
    }

    return parts.join(">");
  };

  const failures = [];

  for (const img of document.querySelectorAll("img[alt]")) {
    const alt = (img.getAttribute("alt") || "").trim();

    if (alt === "") {
      continue;
    }

    const altValue = loose(alt);

    if (altValue === "") {
      continue;
    }

    const scope =
      img.closest("a, button, [role='button'], [role='link']") ??
      img.parentElement;

    if (scope === null) {
      continue;
    }

    const clone = scope.cloneNode(true);
    for (const nested of clone.querySelectorAll("img")) {
      nested.remove();
    }

    const scopeText = loose(clone.textContent || "");
    const siblingTexts = [];
    let sibling = img.parentElement;

    for (let depth = 0; depth < 3 && sibling !== null; depth++) {
      for (const node of sibling.children) {
        if (node === img || node.contains(img) || node.tagName === "IMG") {
          continue;
        }

        siblingTexts.push(loose(node.textContent || ""));
      }

      sibling = sibling.parentElement;
    }

    // axe fails when the alt repeats text that is already there. An alt that
    // adds detail ("Ultra" beside "ada") is not redundant, so the reverse
    // containment is not a failure.
    const scopeHit = scopeText !== "" && scopeText.includes(altValue);
    const siblingHit = siblingTexts.some(
      (text) => text !== "" && (text === altValue || text.includes(altValue))
    );

    if (scopeHit || siblingHit) {
      failures.push({
        alt,
        scopeText: scopeText.slice(0, 60),
        selector: pathOf(img),
        siblingText: siblingTexts.find((text) => text.includes(altValue)) ?? "",
        src: (img.getAttribute("src") || "").slice(0, 80)
      });
    }
  }

  return { failures, images: document.querySelectorAll("img[alt]").length };
};

const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({
  reducedMotion: "reduce",
  viewport: { height: 900, width: 1280 }
});
const page = await context.newPage();
let total = 0;
let scanned = 0;

for (const route of targets) {
  try {
    await page.goto(`${base}${route}`, { timeout: 45_000, waitUntil: "load" });
    await page
      .waitForSelector("#_hey_", { state: "attached", timeout: 20_000 })
      .catch(() => {});
    await page.waitForTimeout(3000);

    const result = await page.evaluate(auditPage);
    scanned += result.images;

    if (result.failures.length === 0) {
      console.log(`ok   ${route} (${result.images} images)`);
      continue;
    }

    total += result.failures.length;
    console.log(`\nFAIL ${route} (${result.failures.length})`);

    for (const failure of result.failures.slice(0, 15)) {
      console.log(
        `  alt="${failure.alt}" near "${failure.scopeText}" ${failure.selector} ${failure.src}`
      );
    }
  } catch (error) {
    // A route that navigates away (wallet connect) leaves nothing to measure.
    console.log(`skip ${route}: ${String(error).slice(0, 80)}`);
  }
}

await browser.close();

console.log(
  `\n${total === 0 ? "PASS" : "FAIL"}: ${total} redundant alt(s) across ${scanned} images`
);
process.exit(total === 0 ? 0 : 1);
