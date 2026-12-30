#!/usr/bin/env node
/**
 * Enforces the interaction standard documented in docs/design.md.
 *
 * Rules:
 *  1. unknown-token          — semantic colour utility with no matching @theme token
 *  2. raw-palette            — Tailwind's default colour palette instead of a token
 *  3. raw-hex                — hard-coded colour literal in UI code
 *  4. raw-shadow             — Tailwind's generic shadow scale instead of a token
 *  5. non-standard-ease      — easing other than `ease-standard`
 *  6. non-standard-duration  — transition duration outside the approved scale
 *  7. transition-all         — animates every property instead of the ones that change
 *  8. numeric-z              — numeric z-index instead of the named ladder
 *  9. bracket-z              — arbitrary z-index instead of the named ladder
 * 10. unknown-z              — z utility with no matching @theme --z-index token
 * 11. focus-suppressed       — !important outline reset with no replacement indicator
 * 12. disabled-opacity       — disabled state that is not opacity-50
 * 13. group-icon-plate       — group logos must sit on surface-group-icon
 * 14. fixed-leading          — a fixed line-height step instead of a ratio step
 * 15. arbitrary-type         — a text size that duplicates a type-scale token
 * 16. scrim-scale            — a media veil outside the three-step scrim scale
 * 17. dimmed-border          — a border token dimmed with an opacity modifier
 * 18. canonical-state-pair   — a hand-written `text-x` + `dark:text-y` state pair
 * 19. raw-form-control       — a form control outside the shared field primitives
 * 20. duplicate-utility      — the same utility twice in one class list
 * 21. hover-without-transition — a hover state that snaps with no transition
 * 22. legacy-radius-name     — the old single-corner ladder instead of the
 *                              role-named `rounded-control|card|panel`
 * 23. unanchored-field-error — an `error` with no message or `name` to anchor it
 * 24. raw-inset-well         — an inset surface typed by hand instead of a well token
 * 25. icon-size              — an `*Icon` element sized outside the `size-icon-*` scale
 * 26. retired-type-step      — `text-xl`, 1px above `text-lg`, instead of a real step
 * 27. brand-palette-immutable — locked `--color-brand-*` hues in `src/styles.css`
 * 28. reduced-motion-zero    — `transition-duration: 0` in reduced-motion CSS breaks `transitionend`
 * 29. banned-font            — Inter / Roboto font declarations in UI source or `index.html`
 * 30. shadow-brand-glow-scope — `shadow-brand-glow` outside the rail compose CTA
 * 31. brand-focus-on-non-field — `focus-visible:outline-brand-*` / `ring-brand-*` outside form field helpers
 *
 * Usage: node script/check-design-standard.mjs
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sourceRoot = join(root, "src");
const themeFile = join(sourceRoot, "styles.css");

const ALLOWED_DURATIONS = new Set(["75", "100", "150", "200", "300"]);

/** Media veils: three levels of black, three of white. Nothing in between. */
const ALLOWED_SCRIMS = new Set([
  "bg-black/25",
  "bg-black/50",
  "bg-black/70",
  "bg-black/85",
  "bg-white/10",
  "bg-white/20",
  "bg-white/40"
]);

/**
 * A state's readable tone is a token (`text-danger-text`), not a pair typed at
 * the call site. These are the exact pairs the tokens replaced.
 */
const CANONICAL_STATE_PAIRS = [
  ["brand", "500", "400"],
  ["brand", "600", "400"],
  ["danger", "600", "500"],
  ["success", "600", "400"],
  ["warning", "800", "200"]
];

/** Form controls are only allowed in the shared primitives. */
const SHARED_CONTROL_DIR = "src/components/Shared/UI/";

/** Native control types that legitimately stay raw (no shared wrapper fits). */
const NATIVE_CONTROL_TYPES =
  /type="(?:checkbox|color|date|file|hidden|radio|range|time)"/;

const LOOKAHEAD_LINES = 12;

/** Documented, intentional deviations. Keep this list short and justified. */
const ALLOWLIST = [
  {
    file: "src/helpers/themeCanvas.ts",
    reason:
      "boot splash must match the CSS canvas hex before theme tokens load",
    rule: "raw-hex"
  },
  {
    file: "src/components/Shared/MediaLightbox/ReelsMediaLightbox.tsx",
    reason:
      "the reels stage is black in both themes, so browser chrome cannot take a theme token",
    rule: "raw-hex"
  },
  {
    file: "src/components/OnchainGm/OnchainGmCard.tsx",
    reason: "per-network brand accents are data, not UI chrome",
    rule: "raw-hex"
  },
  {
    file: "src/components/OnchainGm/OnchainGmCard.tsx",
    reason: "per-network brand accents are data, not UI chrome",
    rule: "raw-palette"
  },
  {
    file: "src/helpers/tokenizedStockTrade/portfolioDonut.ts",
    reason: "the donut series palette is chart data, not UI chrome",
    rule: "raw-hex"
  },
  {
    file: "src/components/Shared/Post/Video.tsx",
    reason: "Livepeer owns the control auto-hide timing",
    rule: "non-standard-duration"
  },
  {
    file: "src/components/Composer/ComposerToolbar.tsx",
    reason:
      "disabled keeps an explicit fill/label palette instead of dimming the enabled one",
    rule: "disabled-opacity"
  },
  {
    file: "src/components/Account/AccountFeedSearch.tsx",
    reason:
      "pill-shaped inline search in the profile header; Input cannot express rounded-full",
    rule: "raw-form-control"
  },
  {
    file: "src/components/Shared/Audio/index.tsx",
    reason:
      "title/artist sit unadorned on artwork, so the field chrome would be wrong",
    rule: "raw-form-control"
  },
  {
    file: "src/components/Shared/MoneySheet/AmountParts.tsx",
    reason:
      "the amount field is a display-size numeral inside a labelled panel, not a form row",
    rule: "raw-form-control"
  },
  {
    file: "src/helpers/designSystem.ts",
    reason:
      "FIELD_EMPHASIS_BORDER_CLASS is a border-tone helper; Input/TextArea/Select each declare their own transition-[border-color,box-shadow]",
    rule: "hover-without-transition"
  },
  {
    file: "src/components/Composer/Actions/SpecialMetadataPicker.tsx",
    reason:
      "a dense settings form needs a native <select> for platform keyboard behaviour",
    rule: "raw-form-control"
  },
  {
    file: "src/components/Premium/PremiumPricingCard.tsx",
    reason:
      "the 96px tier seal is the card's illustration, not a glyph beside text",
    rule: "icon-size"
  },
  {
    file: "src/dev/DesignStandardPreview.tsx",
    reason:
      "the radius gallery paints each corner role on the inset plate; SURFACE_WELL_CLASS only expresses the control step, so the card and panel swatches would misdescribe their own token",
    rule: "raw-inset-well"
  }
];

/**
 * Rule 25. Any width/height/size utility on an `*Icon` element that is not a
 * `size-icon-*` step. `size-full` (fills a sized slot) and em sizes (follow the
 * surrounding text) are not sizes of their own and stay allowed.
 */
const ICON_TAG_START = /<([A-Z][A-Za-z0-9]*Icon)\b/g;
const NON_SCALE_ICON_SIZE =
  /(?<![\w-])(?:[a-z0-9-]+:)*(?:size|h|w)-(?!icon-|full\b|auto\b|fit\b|\[[0-9.]+em\])(?:\[[^\]\s]+\]|[0-9.]+)(?![\w.\]-])/g;

/** Index of the `>` that closes the JSX opening tag at `start`. */
const jsxTagEnd = (source, start) => {
  let depth = 0;
  let quote = null;

  for (let index = start + 1; index < source.length; index += 1) {
    const char = source[index];

    if (quote) {
      if (char === "\\") {
        index += 1;
      } else if (char === quote) {
        quote = null;
      }

      continue;
    }

    if (char === '"' || char === "'" || char === "`") {
      quote = char;
    } else if (char === "{") {
      depth += 1;
    } else if (char === "}") {
      depth -= 1;
    } else if (char === ">" && depth === 0) {
      return index;
    }
  }

  return -1;
};

/** Rule 25, parent form: `[&_svg]:size-4` sizes every child glyph at once. */
const NON_SCALE_SVG_SELECTOR_SIZE =
  /\[&[_>]svg\]:(?:size|h|w)-(?!icon-|full\b)[^\s"'`]+/;

/** Rule 26. The retired type step, with or without a variant prefix. */
const RETIRED_TYPE_STEP = /(?<![\w-])(?:[a-z0-9-]+:)*text-xl(?![\w-])/;

/** Rule 27. Brand hues are fixed product identity — never retuned to match a mockup. */
const LOCKED_BRAND_HUES = {
  "brand-50": "#ffdadb",
  "brand-300": "#ffb2b7",
  "brand-400": "#ff6b82",
  "brand-500": "#fb3a5d",
  "brand-600": "#e0234c",
  "brand-700": "#ba0037",
  "brand-950": "#26030c"
};

/** Rule 29. Inter and Roboto are banned in client UI (OG server TTFs are separate). */
const BANNED_FONT_DECLARATION =
  /(?:font-family\s*:|--font-[a-z0-9-]+\s*:|font-\[)[^\n;]*\b(Inter|Roboto)\b/i;

/** Rule 30. `shadow-brand-glow` is reserved for the rail compose CTA only. */
const SHADOW_BRAND_GLOW_ALLOWED = new Set([
  "src/components/Composer/NewPostFloatingAction.tsx",
  "src/components/Shared/UI/Button.tsx"
]);

/** Rule 31. Brand focus rings belong only on form field primitives/helpers, never icon buttons. */
const BRAND_FOCUS_RING = /focus-visible:(?:outline|ring)-brand-/;
const BRAND_FOCUS_ALLOWED = new Set(["src/helpers/interactionStyles.ts"]);

const isAllowed = (rule, file) =>
  ALLOWLIST.some((entry) => entry.rule === rule && entry.file === file);

const collectSourceFiles = (directory) => {
  const found = [];

  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry);

    if (statSync(path).isDirectory()) {
      found.push(...collectSourceFiles(path));
      continue;
    }

    if (/\.tsx?$/.test(entry) && !/\.test\.tsx?$/.test(entry)) {
      found.push(path);
    }
  }

  return found;
};

const readThemeTokens = () => {
  const css = readFileSync(themeFile, "utf8");
  const colors = new Set();
  const zIndex = new Set(["auto"]);

  for (const match of css.matchAll(/--color-([a-z0-9-]+)\s*:/g)) {
    colors.add(match[1]);
  }

  for (const match of css.matchAll(/--z-index-([a-z0-9-]+)\s*:/g)) {
    zIndex.add(match[1]);
  }

  return { colors, zIndex };
};

/**
 * Block comments span lines, so they are blanked out before the file is split —
 * replacing every non-newline character keeps the reported line numbers honest.
 */
const blankBlockComments = (source) =>
  source.replace(/\/\*[\s\S]*?\*\//g, (comment) =>
    comment.replace(/[^\n]/g, " ")
  );

/** Drop `//` comments but never the `//` inside a URL. */
const stripLineComment = (line) => line.replace(/(^|[^:])\/\/.*$/, "$1");

const SEMANTIC_FAMILIES = "surface|border|text|brand|danger|warning|success";
const DEFAULT_PALETTE_FAMILIES =
  "gray|slate|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const UTILITY_PREFIXES =
  "text|bg|border|ring|outline|caret|fill|stroke|from|to|via|divide|decoration|accent";

const TOKEN_USAGE = new RegExp(
  `(?:^|[\\s"'\`])(?:[a-z-]+:)*(?:${UTILITY_PREFIXES})-((?:${SEMANTIC_FAMILIES})-[a-z0-9-]+)`,
  "g"
);

const RAW_PALETTE = new RegExp(
  `(?:^|[\\s"'\`])(?:[a-z-]+:)*(?:${UTILITY_PREFIXES})-(?:${DEFAULT_PALETTE_FAMILIES})-\\d{2,3}\\b`,
  "g"
);

/** The expression is the shape, not the name — components do not invent one. */
const RAW_SHADOW = /(?<![\w-])shadow-(?:sm|md|lg|xl|2xl|inner)\b/;

/** `drop-shadow-*` is a filter on media, not a surface elevation. */
const NON_STANDARD_EASE = /(?<![\w-])ease-(?:out|in|in-out|linear)\b/;

const TRANSITION_ALL = /(?<![\w-])transition-all\b/;

/**
 * An arbitrary duration is how a call site invents a fifth step next to the
 * 75 / 150 / 200 / 300 ladder (`duration-[250ms]`, `duration-[0ms]`).
 */
const ARBITRARY_DURATION = /(?<![\w-])duration-\[[^\]]+\]/;

/**
 * `animation:` typed at a call site, or an arbitrary `animate-[…]`. Recipes and
 * keyframes live in `motion.css`; the vendored snippet library is CSS, which
 * this checker does not scan. Named `--animate-*` tokens are fine.
 */
const RAW_ANIMATION = /(?<![\w-])animation\s*:|(?<![\w-])animate-\[/;

/** `translate-z-0` and friends belong to transform, not to the z ladder. */
const NUMERIC_Z = /(?<![\w-])z-(?:0|10|20|30|40|50)\b/;
const BRACKET_Z = /(?<![\w-])z-\[[^\]]+\]/;
const Z_USAGE = /(?<![\w-])-?z-([a-z][a-z0-9-]*)\b/g;

const RAW_HEX = /(?<!&)#[0-9a-fA-F]{3,8}\b/g;

/** Fixed steps (`leading-7`) were the single biggest source of line-height drift. */
const FIXED_LEADING = /(?<![\w-])leading-(?:3|4|5|6|7|8|9|10|11|12|14|16|20)\b/;

/**
 * `16px` is the iOS input-zoom floor and is allowed by name; every other
 * sub-20px size is a type-scale token someone retyped.
 */
const ARBITRARY_PX_TYPE = /(?<![\w-])text-\[(\d+(?:\.\d+)?)px\]/g;
const ARBITRARY_REM_TYPE = /(?<![\w-])text-\[(\d*\.?\d+)rem\]/g;
const ARBITRARY_TYPE_EXEMPT_PX = new Set(["16"]);

const SCRIM_USAGE = /(?<![\w-])bg-(?:black|white)\/\d+/g;

const DIMMED_BORDER = /(?<![\w-])(?:border|divide)-border-[a-z]+\/\d+(?![\w-])/;

const FOCUS_REPLACEMENT =
  /focus-visible:(?:ring|outline-(?!none)|border|bg|opacity|underline|shadow)/;

/**
 * Corners are named by role, not by a size ladder: `rounded-control` (14px,
 * buttons/fields/rows), `rounded-card` (18px, media frames), `rounded-panel`
 * (22px, cards/modals/sheets). `rounded-full` is for avatars and badges and
 * `rounded-none` is 0 for square feed rows. The old ladder (`rounded-lg` and
 * friends) described every step with the same 12px value, so the name carried
 * no meaning and drifted; every step is now rejected.
 * Matches the plain form and the directional ladder (`rounded-t-xl`).
 */
const LEGACY_RADIUS =
  /(?<![\w-])rounded-(?:[trbl]{1,2}-)?(?:xs|sm|md|lg|xl|2xl|3xl|4xl)\b/;

/** A hover that changes colour with nothing to ease it reads as a jump. */
const HOVER_STATE = /(?<![\w-])hover:(?:bg|border|text|fill|stroke)-/;

/** Inset surfaces have names; retyping the pair is how they drift apart. */
const INSET_FILL = /(?<![\w-])bg-surface-inset(?![\w/-])/;

const FIELD_ERROR_PROP = /(?<![\w-])error(?:=\{[^}]*\}|\b)/;
const FIELD_ERROR_ANCHOR = /(?<![\w-])(?:name|errorMessage)\s*=/;

/** Tokens that carry a `-` or `:` are utilities; prose never repeats them. */
const UTILITY_ROOT =
  "bg|text|border|rounded|shadow|ring|outline|caret|fill|stroke|z|p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml|gap|space|size|w|h|min|max|flex|grid|items|justify|self|order|overflow|object|opacity|font|leading|tracking|top|bottom|left|right|inset|translate|scale|rotate|duration|delay|ease|transition|animate|backdrop|blur|shrink|grow|aspect|list|resize|cursor|truncate|whitespace|align|relative|absolute|fixed|sticky|hidden|block|inline|pointer";
const UTILITY_TOKEN = new RegExp(`^(?:[a-z0-9-]+:)*(?:${UTILITY_ROOT})(?:-|$)`);

const findDuplicateUtilities = (text) => {
  const seen = new Set();
  const duplicates = new Set();

  for (const token of text.split(/\s+/)) {
    if (!UTILITY_TOKEN.test(token)) {
      continue;
    }

    if (seen.has(token)) {
      duplicates.add(token);
    }

    seen.add(token);
  }

  return [...duplicates];
};

/**
 * A class list can span several lines inside one `cn(...)` / `cva(...)` call,
 * so a hover on one line and its `transition-colors` on another are the same
 * decision. `cva` counts because its base and its variant blocks compose.
 */
const classBlockDeclaresTransition = (lines, index) => {
  const reach = 120;

  for (let start = index; start >= 0 && start >= index - reach; start -= 1) {
    const openIndex = Math.max(
      lines[start].lastIndexOf("cn("),
      lines[start].lastIndexOf("cva(")
    );

    if (openIndex === -1) {
      continue;
    }

    let depth = 1;

    for (
      let cursor = start;
      cursor < lines.length && cursor <= index + reach;
      cursor += 1
    ) {
      const text = lines[cursor];
      const from = cursor === start ? openIndex + 3 : 0;

      for (let at = from; at < text.length; at += 1) {
        if (text[at] === "(") {
          depth += 1;
          continue;
        }

        if (text[at] !== ")") {
          continue;
        }

        depth -= 1;

        if (depth === 0) {
          if (
            lines
              .slice(start, cursor + 1)
              .join("\n")
              .includes("transition-")
          ) {
            return true;
          }

          break;
        }
      }
    }
  }

  return false;
};

const violations = [];

const report = (rule, file, lineNumber, detail) => {
  if (isAllowed(rule, file)) {
    return;
  }

  violations.push({ detail, file, line: lineNumber, rule });
};

const { colors: themeTokens, zIndex: zTokens } = readThemeTokens();

// Rule 27: Verify locked brand hues in src/styles.css.
const stylesCssSource = readFileSync(themeFile, "utf8");
for (const [token, expectedHex] of Object.entries(LOCKED_BRAND_HUES)) {
  const match = stylesCssSource.match(
    new RegExp(`--color-${token}\\s*:\\s*(#[0-9a-fA-F]{6})\\b`)
  );
  if (!match) {
    report(
      "brand-palette-immutable",
      "src/styles.css",
      1,
      `missing locked token --color-${token} (expected ${expectedHex})`
    );
  } else if (match[1].toLowerCase() !== expectedHex) {
    const lineNum = stylesCssSource.slice(0, match.index).split("\n").length;
    report(
      "brand-palette-immutable",
      "src/styles.css",
      lineNum,
      `--color-${token} is ${match[1]}, must remain ${expectedHex}`
    );
  }
}

// Rule 28: Verify reduced-motion transition-duration floor is strictly > 0.
const reducedMotionBlocks = stylesCssSource.matchAll(
  /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\n\s*\}/g
);
for (const block of reducedMotionBlocks) {
  const zeroMatch = block[0].match(
    /transition-duration\s*:\s*0(?:ms|s)?(?:\s*!important)?\s*;/i
  );
  if (zeroMatch) {
    const lineNum = stylesCssSource
      .slice(0, block.index + zeroMatch.index)
      .split("\n").length;
    report(
      "reduced-motion-zero",
      "src/styles.css",
      lineNum,
      "transition-duration: 0 prevents transitionend from firing — keep floor at 0.01ms"
    );
  }
}

// Rule 29 (CSS & index.html): Check banned Inter / Roboto font declarations.
for (const fontFile of ["src/styles.css", "index.html"]) {
  const full = join(root, fontFile);
  const content = readFileSync(full, "utf8");
  content.split("\n").forEach((rawLine, idx) => {
    const line = stripLineComment(rawLine);
    const hit = line.match(BANNED_FONT_DECLARATION);
    if (hit) {
      report(
        "banned-font",
        fontFile,
        idx + 1,
        `banned font ${hit[1]} — use Sofia Pro Soft / Noto Sans`
      );
    }
  });
}

for (const path of collectSourceFiles(sourceRoot)) {
  const file = relative(root, path);
  const source = blankBlockComments(readFileSync(path, "utf8"));
  const lines = source.split("\n");

  if (path.endsWith(".tsx")) {
    for (const tag of source.matchAll(ICON_TAG_START)) {
      const end = jsxTagEnd(source, tag.index);

      if (end < 0) {
        continue;
      }

      const sizes = source.slice(tag.index, end + 1).match(NON_SCALE_ICON_SIZE);

      if (sizes) {
        report(
          "icon-size",
          file,
          source.slice(0, tag.index).split("\n").length,
          `<${tag[1]}> ${sizes.join(" ")} — use a size-icon-* step (3xs 10 · 2xs 12 · xs 14 · sm 16 · md 18 · lg 20 · xl 24 · 2xl 28 · 3xl 32 · hero 48)`
        );
      }
    }
  }

  lines.forEach((rawLine, index) => {
    const lineNumber = index + 1;
    const line = stripLineComment(rawLine);

    for (const match of line.matchAll(TOKEN_USAGE)) {
      const token = match[1].replace(/\/.*$/, "");

      if (!themeTokens.has(token)) {
        report(
          "unknown-token",
          file,
          lineNumber,
          `${token} has no --color-${token} in styles.css`
        );
      }
    }

    for (const match of line.matchAll(RAW_PALETTE)) {
      report(
        "raw-palette",
        file,
        lineNumber,
        `${match[0].trim()} — use a semantic token (danger/warning/success/surface/text/border)`
      );
    }

    if (/^src\/(components|helpers)\//.test(file)) {
      for (const match of line.matchAll(RAW_HEX)) {
        report("raw-hex", file, lineNumber, `${match[0]} — use a theme token`);
      }
    }

    const rawShadow = line.match(RAW_SHADOW);

    if (rawShadow) {
      report(
        "raw-shadow",
        file,
        lineNumber,
        `${rawShadow[0]} — use shadow-card / shadow-elevated / shadow-sticky / shadow-chrome-lift`
      );
    }

    if (NON_STANDARD_EASE.test(line)) {
      report(
        "non-standard-ease",
        file,
        lineNumber,
        `${line.match(NON_STANDARD_EASE)[0]} — use ease-standard`
      );
    }

    if (TRANSITION_ALL.test(line)) {
      report(
        "transition-all",
        file,
        lineNumber,
        "transition-all animates every property — name the ones that change"
      );
    }

    if (NUMERIC_Z.test(line)) {
      report(
        "numeric-z",
        file,
        lineNumber,
        `${line.match(NUMERIC_Z)[0]} — use the named z ladder (z-sticky, z-menu, …)`
      );
    }

    if (BRACKET_Z.test(line)) {
      report(
        "bracket-z",
        file,
        lineNumber,
        `${line.match(BRACKET_Z)[0]} — use the named z ladder (z-sticky, z-menu, …)`
      );
    }

    for (const match of line.matchAll(Z_USAGE)) {
      if (!zTokens.has(match[1])) {
        report(
          "unknown-z",
          file,
          lineNumber,
          `z-${match[1]} has no --z-index-${match[1]} in styles.css`
        );
      }
    }

    if (/outline-none!/.test(line) && !FOCUS_REPLACEMENT.test(line)) {
      report(
        "focus-suppressed",
        file,
        lineNumber,
        "outline-none! without a focus-visible replacement"
      );
    }

    for (const match of line.matchAll(/duration-(\d+)\b/g)) {
      if (!ALLOWED_DURATIONS.has(match[1])) {
        report(
          "non-standard-duration",
          file,
          lineNumber,
          `duration-${match[1]} (allowed: ${[...ALLOWED_DURATIONS].join(", ")})`
        );
      }
    }

    if (ARBITRARY_DURATION.test(line)) {
      report(
        "arbitrary-duration",
        file,
        lineNumber,
        `${line.match(ARBITRARY_DURATION)[0]} — an arbitrary duration invents a fifth step; use duration-75/150/200/300 or a motion recipe`
      );
    }

    if (RAW_ANIMATION.test(line)) {
      report(
        "raw-animation",
        file,
        lineNumber,
        "animation declared at a call site — use a motion recipe class (motion.css) or a --animate-* token"
      );
    }

    for (const match of line.matchAll(/(?<![\w-])disabled:opacity-(\d+)\b/g)) {
      if (match[1] !== "50") {
        report(
          "disabled-opacity",
          file,
          lineNumber,
          `disabled:opacity-${match[1]} (standard: disabled:opacity-50)`
        );
      }
    }

    if (FIXED_LEADING.test(line)) {
      report(
        "fixed-leading",
        file,
        lineNumber,
        `${line.match(FIXED_LEADING)[0]} — use a ratio step (leading-tight/snug/normal/relaxed) so the type scale owns the line box`
      );
    }

    if (NON_SCALE_SVG_SELECTOR_SIZE.test(line)) {
      report(
        "icon-size",
        file,
        lineNumber,
        `${line.match(NON_SCALE_SVG_SELECTOR_SIZE)[0]} — size child glyphs with a size-icon-* step`
      );
    }

    if (RETIRED_TYPE_STEP.test(line)) {
      report(
        "retired-type-step",
        file,
        lineNumber,
        `${line.match(RETIRED_TYPE_STEP)[0]} is 1px above text-lg — use text-lg (17) or text-2xl (20)`
      );
    }

    for (const match of line.matchAll(ARBITRARY_PX_TYPE)) {
      if (!ARBITRARY_TYPE_EXEMPT_PX.has(match[1]) && Number(match[1]) < 20) {
        report(
          "arbitrary-type",
          file,
          lineNumber,
          `text-[${match[1]}px] duplicates a type-scale token — use text-xs/sm/base`
        );
      }
    }

    for (const match of line.matchAll(ARBITRARY_REM_TYPE)) {
      if (Number(match[1]) * 16 < 20 && Number(match[1]) !== 1) {
        report(
          "arbitrary-type",
          file,
          lineNumber,
          `text-[${match[1]}rem] duplicates a type-scale token — use text-xs/sm/base`
        );
      }
    }

    for (const match of line.matchAll(SCRIM_USAGE)) {
      if (!ALLOWED_SCRIMS.has(match[0])) {
        report(
          "scrim-scale",
          file,
          lineNumber,
          `${match[0]} — media veils are bg-black/25|50|70|85 and bg-white/10|20|40`
        );
      }
    }

    const dimmedBorder = line.match(DIMMED_BORDER);

    if (dimmedBorder) {
      report(
        "dimmed-border",
        file,
        lineNumber,
        `${dimmedBorder[0]} — pick border-subtle/default/strong instead of dimming a border token`
      );
    }

    for (const [family, lightStep, darkStep] of CANONICAL_STATE_PAIRS) {
      const light = `text-${family}-${lightStep}`;
      const dark = `dark:text-${family}-${darkStep}`;

      if (line.includes(light) && line.includes(dark)) {
        report(
          "canonical-state-pair",
          file,
          lineNumber,
          `${light} + ${dark} — use text-${family}-text, which resolves per theme`
        );
      }
    }

    const controlMatch = line.match(/<(input|textarea|select)\b/);

    if (controlMatch && !file.startsWith(SHARED_CONTROL_DIR)) {
      const ahead = lines.slice(index, index + LOOKAHEAD_LINES).join("\n");

      if (!NATIVE_CONTROL_TYPES.test(ahead)) {
        report(
          "raw-form-control",
          file,
          lineNumber,
          `raw <${controlMatch[1]}> — use the shared field primitive (Input / TextArea / Select)`
        );
      }
    }

    if (
      /Group|PostAccount|CommunityCover|HomePinnedGroups|GroupFeedSelector/.test(
        file
      ) &&
      /bg-surface-raised/.test(line) &&
      /object-contain/.test(line)
    ) {
      report(
        "group-icon-plate",
        file,
        lineNumber,
        "group logos must use bg-surface-group-icon / GROUP_ICON_SURFACE_CLASS, not surface-raised"
      );
    }

    if (!file.startsWith("src/i18n/")) {
      for (const literal of line.matchAll(/"([^"\n]+)"/g)) {
        for (const duplicate of findDuplicateUtilities(literal[1])) {
          report(
            "duplicate-utility",
            file,
            lineNumber,
            `${duplicate} appears twice in one class list`
          );
        }
      }
    }

    if (
      HOVER_STATE.test(line) &&
      !/(?<![\w-])transition-/.test(line) &&
      !classBlockDeclaresTransition(lines, index)
    ) {
      report(
        "hover-without-transition",
        file,
        lineNumber,
        `${line.match(HOVER_STATE)[0]}… with no transition — add transition-colors duration-150 ease-standard`
      );
    }

    const legacyRadius = line.match(LEGACY_RADIUS);

    if (legacyRadius) {
      report(
        "legacy-radius-name",
        file,
        lineNumber,
        `${legacyRadius[0]} — corners are named by role: rounded-control (14px), rounded-card (18px) or rounded-panel (22px)`
      );
    }

    if (
      INSET_FILL.test(line) &&
      /(?<![\w-])rounded-(?:control|card|panel)\b/.test(line) &&
      !file.endsWith("helpers/surfaceLayers.ts")
    ) {
      report(
        "raw-inset-well",
        file,
        lineNumber,
        "inset surface typed by hand — use SURFACE_WELL_CLASS / SURFACE_WELL_FRAMED_CLASS / WELL_SHIMMER_CLASS"
      );
    }

    const fieldControl = line.match(/<(Input|TextArea|SearchAccounts)\b/);

    if (fieldControl) {
      const ahead = lines.slice(index, index + LOOKAHEAD_LINES).join("\n");
      const hasError = FIELD_ERROR_PROP.test(ahead);

      if (
        hasError &&
        !FIELD_ERROR_ANCHOR.test(ahead) &&
        !/hideError/.test(ahead)
      ) {
        report(
          "unanchored-field-error",
          file,
          lineNumber,
          `<${fieldControl[1]}> sets error with no name/errorMessage — the message can never be announced`
        );
      }
    }

    if (BANNED_FONT_DECLARATION.test(line)) {
      report(
        "banned-font",
        file,
        lineNumber,
        "Inter/Roboto is banned in UI — use Sofia Pro Soft / Noto Sans"
      );
    }

    if (/\bBoltIcon\b/.test(line)) {
      report(
        "banned-icon",
        file,
        lineNumber,
        "BoltIcon is banned across Hey UI — use a context-appropriate icon (e.g. GiftIcon for Daily HP, RepostIcon for reposts)"
      );
    }

    if (
      /(?<![\w-])shadow-brand-glow\b/.test(line) &&
      !SHADOW_BRAND_GLOW_ALLOWED.has(file)
    ) {
      report(
        "shadow-brand-glow-scope",
        file,
        lineNumber,
        "shadow-brand-glow is reserved for the rail compose CTA only"
      );
    }

    if (BRAND_FOCUS_RING.test(line) && !BRAND_FOCUS_ALLOWED.has(file)) {
      report(
        "brand-focus-on-non-field",
        file,
        lineNumber,
        "brand focus ring/outline belongs only on form fields (FIELD_FOCUS_RING_CLASS); use focus-visible:bg-* or underline on controls"
      );
    }
  });
}

if (violations.length === 0) {
  console.log(
    `Design standard OK — ${themeTokens.size} colour tokens, ${zTokens.size} z layers, no violations.`
  );
  process.exit(0);
}

const byRule = new Map();

for (const violation of violations) {
  const bucket = byRule.get(violation.rule) ?? [];
  bucket.push(violation);
  byRule.set(violation.rule, bucket);
}

console.error(`Design standard: ${violations.length} violation(s).\n`);

for (const [rule, entries] of byRule) {
  console.error(`[${rule}] ${entries.length}`);

  for (const entry of entries) {
    console.error(`  ${entry.file}:${entry.line} — ${entry.detail}`);
  }

  console.error("");
}

console.error(
  "Fix design token/interaction drift above (source of truth: src/styles.css & script/check-design-standard.mjs)."
);
process.exit(1);
