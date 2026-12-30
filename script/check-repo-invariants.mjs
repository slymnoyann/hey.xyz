#!/usr/bin/env node
/**
 * Enforces repository architecture, performance, testing, and SQL invariants
 * that previously lived only as prose in AGENTS.md, PERFORMANCE_BASELINE.md,
 * and docs/*.md.
 *
 * Rules:
 *  1. no-e2e-wait-for-timeout        — visual specs use DOM/state phases, never waitForTimeout
 *  2. no-cjk-webfont-packages        — Japanese/Chinese use platform fonts, never @fontsource/noto-sans-jp|sc
 *  3. no-ui-barrel-on-cold-path      — cold shell/Home/Navbar use deep imports from @/components/Shared/UI/*
 *  4. no-namespace-react-lazy        — SSR lazy plugin rewrites named `lazy` from "react", not `React.lazy`
 *  5. single-composer-provider       — ComposerProvider mounts only in ModalComposer (never in feed)
 *  6. premium-batch-read-isolation   — premiumSubscriptionBatchReads must not import write helpers
 *  7. no-lazy-markup                 — user-facing markdown uses sync Markup directly
 *  8. php-client-image-transform-parity — PHP and TS feed ImageKit transforms must match verbatim
 *  9. emoji-autocomplete-shortcodes  — shortcode autocomplete reads /emojis/shortcodes/, never full payload
 * 10. daily-hp-claims-union          — latest interaction-HP SQL rebuild functions must union daily_hp_claims
 * 11. vitest-includes-tsx            — vite.config.mjs must discover src/**\/*.test.tsx component tests
 * 12. no-duplicate-mobile-media-query — import MOBILE_MAX_WIDTH_QUERY instead of duplicating "(max-width: 743px)"
 * 13. no-ring-on-inset-well          — recessed wells use SURFACE_WELL_CLASS / SURFACE_WELL_FRAMED_CLASS without ring-border-subtle
 *
 * Usage: node script/check-repo-invariants.mjs
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const violations = [];

const report = (rule, file, detail) => {
  violations.push({ detail, file, rule });
};

const walk = (dir, matchRe, out = []) => {
  if (!existsSync(dir)) {
    return out;
  }
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, matchRe, out);
    } else if (matchRe.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
};

const stripComments = (source) =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/[^\n]*/g, "$1");

// 1. no-e2e-wait-for-timeout
for (const file of walk(join(root, "e2e"), /\.visual\.spec\.ts$/)) {
  const text = stripComments(readFileSync(file, "utf8"));
  if (/\bwaitForTimeout\s*\(/.test(text)) {
    report(
      "no-e2e-wait-for-timeout",
      relative(root, file),
      "visual regression specs must use DOM/state load-phase signals, never waitForTimeout()"
    );
  }
}

// 2. no-cjk-webfont-packages
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const allDeps = {
  ...(pkg.dependencies ?? {}),
  ...(pkg.devDependencies ?? {})
};
for (const banned of ["@fontsource/noto-sans-jp", "@fontsource/noto-sans-sc"]) {
  if (banned in allDeps) {
    report(
      "no-cjk-webfont-packages",
      "package.json",
      `${banned} emits ~10 MB of font subsets — CJK must stay on platform system fonts`
    );
  }
}

// 3. no-ui-barrel-on-cold-path
const coldTargets = [
  "src/main.tsx",
  "src/components/Common/Layout.tsx",
  "src/components/Common/Providers",
  "src/components/Shared/Navbar",
  "src/components/Home"
];
for (const target of coldTargets) {
  const fullTarget = join(root, target);
  if (!existsSync(fullTarget)) {
    continue;
  }
  const files = statSync(fullTarget).isDirectory()
    ? walk(fullTarget, /\.tsx?$/)
    : [fullTarget];
  for (const file of files) {
    if (/\.test\.tsx?$/.test(file)) {
      continue;
    }
    const text = stripComments(readFileSync(file, "utf8"));
    if (/from\s+["']@\/components\/Shared\/UI["']/.test(text)) {
      report(
        "no-ui-barrel-on-cold-path",
        relative(root, file),
        "use deep imports (@/components/Shared/UI/<Component>) on cold paths"
      );
    }
  }
}

// 4, 5, 7: scan src TS/TSX
const srcFiles = walk(join(root, "src"), /\.tsx?$/).filter(
  (file) => !/\.test\.tsx?$/.test(file)
);
const composerProviderMounts = [];

for (const file of srcFiles) {
  const rel = relative(root, file);
  const text = stripComments(readFileSync(file, "utf8"));

  if (/\bReact\.lazy\s*\(/.test(text)) {
    report(
      "no-namespace-react-lazy",
      rel,
      'use named `import { lazy } from "react"` so server/ssrLazyPlugin.mjs can track SSR chunks'
    );
  }

  if (/<ComposerProvider\b/.test(text)) {
    composerProviderMounts.push(rel);
  }

  if (/\bLazyMarkup\b/.test(text)) {
    report(
      "no-lazy-markup",
      rel,
      "use synchronous @/components/Shared/Markup for user-facing markdown"
    );
  }
}

if (
  composerProviderMounts.length !== 1 ||
  composerProviderMounts[0] !== "src/components/Composer/ModalComposer.tsx"
) {
  report(
    "single-composer-provider",
    composerProviderMounts.join(", ") ||
      "src/components/Composer/ModalComposer.tsx",
    `expected ComposerProvider only in src/components/Composer/ModalComposer.tsx (found: ${composerProviderMounts.join(", ") || "none"})`
  );
}

// 6. premium-batch-read-isolation
const batchReadsPath = join(
  root,
  "src/helpers/premiumSubscriptionBatchReads.ts"
);
if (existsSync(batchReadsPath)) {
  const text = stripComments(readFileSync(batchReadsPath, "utf8"));
  if (/from\s+["']@\/helpers\/premiumSubscription["']/.test(text)) {
    report(
      "premium-batch-read-isolation",
      "src/helpers/premiumSubscriptionBatchReads.ts",
      "import ABI only from @/helpers/premiumSubscriptionAbi so write helpers stay off the feed graph"
    );
  }
}

// 8. php-client-image-transform-parity
const phpBootstrap = readFileSync(
  join(root, "public/og/bootstrap.php"),
  "utf8"
);
const tsConstants = readFileSync(join(root, "src/data/constants.ts"), "utf8");
const phpDesktop = phpBootstrap.match(
  /const\s+TRANSFORM_VISIBLE_CONTENT\s*=\s*'([^']+)'/
)?.[1];
const phpMobile = phpBootstrap.match(
  /const\s+TRANSFORM_VISIBLE_CONTENT_MOBILE\s*=\s*'([^']+)'/
)?.[1];
const tsDesktop = tsConstants.match(/ATTACHMENT_FEED\s*:\s*"([^"]+)"/)?.[1];
const tsMobile = tsConstants.match(
  /ATTACHMENT_FEED_MOBILE\s*:\s*"([^"]+)"/
)?.[1];

if (!phpDesktop || !tsDesktop || phpDesktop !== tsDesktop) {
  report(
    "php-client-image-transform-parity",
    "public/og/bootstrap.php <-> src/data/constants.ts",
    `desktop transform mismatch: PHP=${phpDesktop ?? "missing"} vs TS=${tsDesktop ?? "missing"}`
  );
}
if (!phpMobile || !tsMobile || phpMobile !== tsMobile) {
  report(
    "php-client-image-transform-parity",
    "public/og/bootstrap.php <-> src/data/constants.ts",
    `mobile transform mismatch: PHP=${phpMobile ?? "missing"} vs TS=${tsMobile ?? "missing"}`
  );
}

// 9. emoji-autocomplete-shortcodes
const useEmojisPath = join(root, "src/hooks/prosekit/useEmojis.tsx");
if (existsSync(useEmojisPath)) {
  const text = readFileSync(useEmojisPath, "utf8");
  if (!text.includes("/emojis/shortcodes/")) {
    report(
      "emoji-autocomplete-shortcodes",
      "src/hooks/prosekit/useEmojis.tsx",
      "shortcodes source must load /emojis/shortcodes/<locale>.json, not the full emoji payload"
    );
  }
}

// 10. daily-hp-claims-union
const migrationsDir = join(root, "supabase/migrations");
if (existsSync(migrationsDir)) {
  const sqlFiles = readdirSync(migrationsDir)
    .filter((name) => name.endsWith(".sql"))
    .sort();
  const latestBodies = new Map();
  const fnRe =
    /create\s+or\s+replace\s+function\s+public\.(rebuild_leaderboard_interaction_hp|refresh_leaderboard_[a-z]+_hp)\s*\(\s*\)[\s\S]*?\$\$[\s\S]*?\$\$/gi;

  for (const name of sqlFiles) {
    // Daily HP claims were introduced in 20261026054921_create_daily_hp_claim.sql
    if (name < "20261026054921") {
      continue;
    }
    const sql = readFileSync(join(migrationsDir, name), "utf8");
    for (const match of sql.matchAll(fnRe)) {
      latestBodies.set(match[1].toLowerCase(), {
        body: match[0],
        file: `supabase/migrations/${name}`
      });
    }
  }

  for (const [fnName, { body, file }] of latestBodies) {
    if (!/\bdaily_hp_claims\b/i.test(body)) {
      report(
        "daily-hp-claims-union",
        file,
        `public.${fnName}() rebuilds interaction HP without unioning daily_hp_claims`
      );
    }
  }
}

// 11. vitest-includes-tsx
const viteConfigPath = join(root, "vite.config.mjs");
if (existsSync(viteConfigPath)) {
  const viteConfig = readFileSync(viteConfigPath, "utf8");
  if (!viteConfig.includes("src/**/*.test.tsx")) {
    report(
      "vitest-includes-tsx",
      "vite.config.mjs",
      'test.include must include "src/**/*.test.tsx" so TSX component tests are discovered by Vitest'
    );
  }
}

// 12. no-duplicate-mobile-media-query & 13. no-ring-on-inset-well
for (const file of srcFiles) {
  const rel = relative(root, file);
  const text = stripComments(readFileSync(file, "utf8"));

  if (
    rel !== "src/helpers/mobileFeedPerformance.ts" &&
    /["']\(max-width:\s*743px\)["']/.test(text)
  ) {
    report(
      "no-duplicate-mobile-media-query",
      rel,
      'import MOBILE_MAX_WIDTH_QUERY from "@/helpers/mobileFeedPerformance" instead of duplicating "(max-width: 743px)"'
    );
  }

  for (const line of text.split("\n")) {
    if (
      /\bSURFACE_WELL(?:_FRAMED)?_CLASS\b/.test(line) &&
      /\bring-(?:1|border-subtle)\b/.test(line)
    ) {
      report(
        "no-ring-on-inset-well",
        rel,
        "do not stack ring-1/ring-border-subtle on SURFACE_WELL_CLASS; use SURFACE_WELL_FRAMED_CLASS if a hairline frame is needed"
      );
    }
  }
}

if (violations.length === 0) {
  console.log("Repo invariants OK — 13 executable rules, no violations.");
  process.exit(0);
}

console.error(`Repo invariants: ${violations.length} violation(s).\n`);
for (const v of violations) {
  console.error(`[${v.rule}] ${v.file}`);
  console.error(`  ${v.detail}`);
}
process.exit(1);
