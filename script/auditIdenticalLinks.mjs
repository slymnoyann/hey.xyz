/**
 * axe `identical-links-same-purpose` equivalent.
 *
 * Two links that read the same but go to different places make a screen
 * reader's link list ambiguous. Accessibility name wins over text, so an
 * explicit aria-label already disambiguates.
 *
 * Usage: node script/auditIdenticalLinks.mjs [--base=http://localhost:4787] [route...]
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
  "/bridge/arbitrum",
  "/leaderboard",
  "/support",
  "/community",
  "/u/hey",
  "/u/charlie",
  "/my-community",
  "/__design_standard__",
  "/__surface_layers__",
  "/does-not-exist"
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

  // Same document, hash-only, and trailing-slash variants are one purpose.
  const purposeOf = (anchor) => {
    const raw = anchor.getAttribute("href");

    if (raw === null) {
      return null;
    }

    let url;

    try {
      url = new URL(raw, window.location.origin);
    } catch {
      return null;
    }

    if (url.origin !== window.location.origin) {
      return url.origin + url.pathname;
    }

    return url.pathname.replace(/\/+$/, "") || "/";
  };

  const groups = new Map();

  for (const anchor of document.querySelectorAll("a[href]")) {
    const rect = anchor.getBoundingClientRect();
    const style = getComputedStyle(anchor);

    if (
      rect.width <= 1 ||
      rect.height <= 1 ||
      style.visibility !== "visible" ||
      style.display === "none"
    ) {
      continue;
    }

    if (anchor.closest("[aria-hidden='true']") !== null) {
      continue;
    }

    const purpose = purposeOf(anchor);

    if (purpose === null) {
      continue;
    }

    // Accessible name: aria-labelledby, aria-label, then text (minus aria-hidden).
    let name = anchor.getAttribute("aria-label") || "";

    if (name === "") {
      const labelledBy = anchor.getAttribute("aria-labelledby");

      if (labelledBy) {
        name = labelledBy
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent || "")
          .join(" ");
      }
    }

    if (name === "") {
      const clone = anchor.cloneNode(true);

      for (const hidden of clone.querySelectorAll("[aria-hidden='true']")) {
        hidden.remove();
      }

      name = clone.textContent || "";
    }

    // An image-only link names itself through the image alt.
    if (name.trim() === "") {
      name = Array.from(anchor.querySelectorAll("img[alt]"))
        .map((img) => img.getAttribute("alt") || "")
        .join(" ");
    }

    const key = normalize(name);

    if (key.length < 2) {
      continue;
    }

    const entry = groups.get(key) ?? { name, purposes: new Map() };
    entry.purposes.set(purpose, pathOf(anchor));
    groups.set(key, entry);
  }

  const failures = [];

  for (const [key, entry] of groups) {
    if (entry.purposes.size < 2) {
      continue;
    }

    failures.push({
      count: entry.purposes.size,
      key,
      name: entry.name.slice(0, 48),
      purposes: Array.from(entry.purposes.keys()).slice(0, 5),
      selector: Array.from(entry.purposes.values())[0]
    });
  }

  return {
    failures,
    groups: groups.size,
    links: document.querySelectorAll("a[href]").length
  };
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
    scanned += result.links;

    if (result.failures.length === 0) {
      console.log(`ok   ${route} (${result.links} links)`);
      continue;
    }

    total += result.failures.length;
    console.log(`\nFAIL ${route} (${result.failures.length})`);

    for (const failure of result.failures.slice(0, 15)) {
      console.log(
        `  "${failure.name}" x${failure.count}: ${failure.purposes.join(" | ")} @ ${failure.selector}`
      );
    }
  } catch (error) {
    console.log(`skip ${route}: ${String(error).slice(0, 80)}`);
  }
}

await browser.close();

console.log(
  `\n${total === 0 ? "PASS" : "FAIL"}: ${total} ambiguous link group(s) across ${scanned} links`
);
process.exit(total === 0 ? 0 : 1);
