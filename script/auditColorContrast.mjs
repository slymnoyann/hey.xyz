/**
 * WCAG 2.2 SC 1.4.3 color-contrast audit (axe `color-contrast` equivalent).
 *
 * Walks every visible text node, composites translucent backgrounds up the
 * ancestor chain, and compares the rendered text colour against the painted
 * surface in both themes. Elements sitting on a background image or gradient
 * are reported as unverified instead of guessed.
 *
 * Usage: node script/auditColorContrast.mjs [--base=http://localhost:4787] [route...]
 */
import { chromium } from "@playwright/test";

const DEFAULT_ROUTES = [
  "/",
  "/terms",
  "/privacy",
  "/guidelines",
  "/stock",
  "/bridge",
  "/leaderboard",
  "/support"
];

const args = process.argv.slice(2);
const verbose = args.includes("--verbose");
const baseArg = args.find((arg) => arg.startsWith("--base="));
const base = baseArg
  ? baseArg.slice("--base=".length)
  : "http://localhost:4787";
const routes = args.filter(
  (arg) => !arg.startsWith("--base=") && !arg.startsWith("--")
);
const targets = routes.length > 0 ? routes : DEFAULT_ROUTES;

const auditPage = () => {
  const encodeGamma = (linear) => {
    const value =
      linear <= 0.0031308
        ? 12.92 * linear
        : 1.055 * linear ** (1 / 2.4) - 0.055;

    return Math.min(255, Math.max(0, Math.round(value * 255)));
  };

  const fromOklab = (lightness, a, b) => {
    const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const red = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    const green = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    const blue = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

    return [encodeGamma(red), encodeGamma(green), encodeGamma(blue)];
  };

  const parseAlpha = (raw) => {
    if (raw === undefined) {
      return 1;
    }

    const value = Number.parseFloat(raw);

    if (Number.isNaN(value)) {
      return 1;
    }

    return raw.endsWith("%") ? value / 100 : value;
  };

  // Tailwind v4 emits colour-mix for `/xx` opacity, which Chromium serialises
  // as oklab(...). Reading only rgb() silently treated those fills as absent.
  const parseColor = (value) => {
    if (!value || value === "transparent") {
      return null;
    }

    const rgb = value.match(
      /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.%]+))?\s*\)/
    );

    if (rgb !== null) {
      return [
        Number.parseFloat(rgb[1]),
        Number.parseFloat(rgb[2]),
        Number.parseFloat(rgb[3]),
        parseAlpha(rgb[4])
      ];
    }

    const oklab = value.match(
      /oklab\(\s*([\d.]+%?)\s+(-?[\d.]+)\s+(-?[\d.]+)(?:\s*\/\s*([\d.%]+))?\s*\)/
    );

    if (oklab !== null) {
      const lightness = oklab[1].endsWith("%")
        ? Number.parseFloat(oklab[1]) / 100
        : Number.parseFloat(oklab[1]);

      return [
        ...fromOklab(
          lightness,
          Number.parseFloat(oklab[2]),
          Number.parseFloat(oklab[3])
        ),
        parseAlpha(oklab[4])
      ];
    }

    const oklch = value.match(
      /oklch\(\s*([\d.]+%?)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.%]+))?\s*\)/
    );

    if (oklch !== null) {
      const lightness = oklch[1].endsWith("%")
        ? Number.parseFloat(oklch[1]) / 100
        : Number.parseFloat(oklch[1]);
      const chroma = Number.parseFloat(oklch[2]);
      const hue = (Number.parseFloat(oklch[3]) * Math.PI) / 180;

      return [
        ...fromOklab(lightness, chroma * Math.cos(hue), chroma * Math.sin(hue)),
        parseAlpha(oklch[4])
      ];
    }

    const srgb = value.match(
      /color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.%]+))?\s*\)/
    );

    if (srgb !== null) {
      return [
        Math.round(Number.parseFloat(srgb[1]) * 255),
        Math.round(Number.parseFloat(srgb[2]) * 255),
        Math.round(Number.parseFloat(srgb[3]) * 255),
        parseAlpha(srgb[4])
      ];
    }

    return null;
  };

  const toLinear = (channel) => {
    const value = channel / 255;

    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };

  const luminance = ([r, g, b]) =>
    0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

  const contrast = (a, b) => {
    const la = luminance(a);
    const lb = luminance(b);
    const [hi, lo] = la > lb ? [la, lb] : [lb, la];

    return (hi + 0.05) / (lo + 0.05);
  };

  const over = (fg, bg) => {
    const alpha = fg[3];

    return [
      Math.round(fg[0] * alpha + bg[0] * (1 - alpha)),
      Math.round(fg[1] * alpha + bg[1] * (1 - alpha)),
      Math.round(fg[2] * alpha + bg[2] * (1 - alpha)),
      1
    ];
  };

  const describe = ([r, g, b]) =>
    `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;

  const pathOf = (el) => {
    const parts = [];
    let node = el;

    while (node && node !== document.body && parts.length < 4) {
      const tag = node.tagName.toLowerCase();
      const cls = (node.className || "")
        .toString()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 3)
        .join(".");
      parts.unshift(cls ? `${tag}.${cls}` : tag);
      node = node.parentElement;
    }

    return parts.join(">");
  };

  const failures = [];
  const unverified = [];

  for (const el of document.querySelectorAll("body *")) {
    if (!(el instanceof HTMLElement)) {
      continue;
    }

    const text = Array.from(el.childNodes)
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent || "")
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();

    if (text === "") {
      continue;
    }

    const style = getComputedStyle(el);

    if (
      style.display === "none" ||
      style.visibility !== "visible" ||
      style.backgroundClip === "text" ||
      style.webkitTextFillColor === "transparent"
    ) {
      continue;
    }

    const rect = el.getBoundingClientRect();

    // Screen-reader-only nodes are clipped to 1px and never painted.
    if (rect.width <= 1 || rect.height <= 1) {
      continue;
    }

    // WCAG 1.4.3 exempts inactive controls; axe skips them too.
    if (
      el.closest(
        "button:disabled, input:disabled, select:disabled, textarea:disabled, fieldset:disabled, [aria-disabled='true']"
      ) !== null
    ) {
      continue;
    }

    if (
      style.textShadow !== "none" &&
      /rgba?\(0, 0, 0/.test(style.textShadow)
    ) {
      continue;
    }

    let opacity = 1;
    let imageUntilOpaque = false;
    const layers = [];
    let reachedOpaque = false;
    let node = el;

    while (node !== null) {
      const cs = getComputedStyle(node);
      opacity *= Number.parseFloat(cs.opacity || "1");

      if (!reachedOpaque) {
        if (cs.backgroundImage && cs.backgroundImage !== "none") {
          imageUntilOpaque = true;
        }

        const painted = parseColor(cs.backgroundColor);

        if (painted !== null && painted[3] > 0) {
          layers.push(painted);

          if (painted[3] >= 0.999) {
            reachedOpaque = true;
          }
        }
      }

      node = node.parentElement;
    }

    // Composite farthest-first: a background behind the element paints first,
    // then each nearer layer on top. Doing this in walk order inverted every
    // translucent fill under an opaque ancestor.
    let bg = [255, 255, 255, 1];

    for (let i = layers.length - 1; i >= 0; i--) {
      bg = over(layers[i], bg);
    }

    if (opacity <= 0.05) {
      continue;
    }

    const color = parseColor(style.color);

    if (color === null) {
      continue;
    }

    const fg = over([color[0], color[1], color[2], color[3] * opacity], bg);
    const size = Number.parseFloat(style.fontSize || "0");
    const weight = Number.parseInt(style.fontWeight || "400", 10);
    const isLarge = size >= 24 || (size >= 18.66 && weight >= 700);
    const required = isLarge ? 3 : 4.5;
    const ratio = contrast(fg, bg);
    const entry = {
      background: describe(bg),
      color: describe(fg),
      ratio: Number(ratio.toFixed(2)),
      required,
      selector: pathOf(el),
      size,
      text: text.slice(0, 48),
      weight
    };

    // A ghost watermark is a painted backdrop, not text: aria-hidden, absolute,
    // and non-interactive. Counts and separators that are merely aria-hidden
    // (their label already carries the value) are still measured.
    const hiddenAncestor = el.closest("[aria-hidden='true']");

    if (hiddenAncestor !== null) {
      const hiddenStyle = getComputedStyle(hiddenAncestor);

      if (
        hiddenStyle.pointerEvents === "none" &&
        (hiddenStyle.position === "absolute" ||
          hiddenStyle.position === "fixed")
      ) {
        unverified.push({ ...entry, decorative: true });
        continue;
      }
    }

    if (imageUntilOpaque && !reachedOpaque) {
      unverified.push(entry);
      continue;
    }

    if (ratio + 0.005 < required) {
      failures.push(entry);
    }
  }

  const seen = new Set();
  const dedupe = (list) =>
    list.filter((entry) => {
      const key = `${entry.selector}|${entry.color}|${entry.background}|${entry.size}|${entry.weight}`;

      if (seen.has(key)) {
        return false;
      }

      seen.add(key);

      return true;
    });

  return {
    failures: dedupe(failures),
    scanned: document.querySelectorAll("body *").length,
    unverified: dedupe(unverified)
  };
};

const browser = await chromium.launch({ channel: "chrome" });
const report = {};
let totalFailures = 0;

// The boot script reads localStorage "theme", so the theme is applied before
// first paint. Toggling the class afterwards races with transitions and with
// rows that React mounts after the first measurement.
for (const theme of ["light", "dark"]) {
  const context = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { height: 900, width: 1280 }
  });
  await context.addInitScript((next) => {
    try {
      window.localStorage.setItem("theme", next);
    } catch {
      // about:blank has an opaque origin.
    }
  }, theme);
  await context.addCookies([{ name: "hey_theme", url: base, value: theme }]);
  const page = await context.newPage();

  for (const route of targets) {
    await page.goto(`${base}${route}`, { timeout: 45_000, waitUntil: "load" });
    await page
      .waitForSelector("#_hey_", { state: "attached", timeout: 20_000 })
      .catch(() => {});
    await page.waitForTimeout(3000);

    const applied = await page.evaluate(() =>
      document.documentElement.classList.contains("dark")
    );

    const result = await page.evaluate(auditPage);
    const key = `${theme} ${route}`;
    report[key] = { ...result, applied };

    if (applied !== (theme === "dark")) {
      console.log(`warn ${key}: theme class did not match the requested theme`);
    }

    if (result.failures.length > 0) {
      totalFailures += result.failures.length;
      console.log(`\nFAIL ${key} (${result.failures.length})`);
      for (const failure of result.failures.slice(0, 12)) {
        console.log(
          `  ${failure.ratio}:1 < ${failure.required} ${failure.color} on ${failure.background} ${failure.size}px/${failure.weight} "${failure.text}" ${failure.selector}`
        );
      }
    } else {
      console.log(
        `ok   ${key} (${result.scanned} nodes, ${result.unverified.length} unverified)`
      );
    }

    if (verbose) {
      for (const item of result.unverified.slice(0, 6)) {
        console.log(
          `  skip ${item.color} on ${item.background} ${item.size}px "${item.text}" ${item.selector}${item.decorative ? " (decorative)" : ""}`
        );
      }
    }
  }

  await context.close();
}

await browser.close();

console.log(
  `\n${totalFailures === 0 ? "PASS" : "FAIL"}: ${totalFailures} contrast failure(s)`
);
process.exit(totalFailures === 0 ? 0 : 1);
