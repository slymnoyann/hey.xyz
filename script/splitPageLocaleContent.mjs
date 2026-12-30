#!/usr/bin/env node
/**
 * Rewrites `src/i18n/locales/pages/<page>/index.ts` so only English is bundled
 * with the page chunk. Every other locale becomes a dynamic loader.
 *
 * The previous shape (`import { termsPageDe } from "./de"` for all 13 locales)
 * shipped the entire legal corpus to every visitor. Loaders keep the page chunk
 * at English size; `loadPageRoute` fetches the active locale in parallel.
 *
 * Usage: node script/splitPageLocaleContent.mjs
 *        node script/splitPageLocaleContent.mjs --check
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pagesDir = join(root, "src", "i18n", "locales", "pages");
const isCheck = process.argv.includes("--check");

const LOCALES = [
  "de",
  "en",
  "es",
  "fr",
  "id",
  "ja",
  "ms",
  "ru",
  "ta",
  "tr",
  "uk",
  "vi",
  "zh"
];

/**
 * Pages whose content modules are imported only by their page component (or by
 * a component that itself lives in a lazy page chunk). Shared catalogs
 * (`shared`, `accountAnalytics`, `authorPayoutLeaderboard`) stay synchronous.
 */
const PAGES = [
  "bot",
  "copyright",
  "developer",
  "guidelines",
  "howItWorks",
  "privacy",
  "referral",
  "socialPayment",
  "socialPaymentLeaderboard",
  "support",
  "terms",
  "userRewardsLeaderboard"
];

const INDEX_PATH = join(pagesDir, "%s", "index.ts");

const readExisting = (page) => {
  const path = INDEX_PATH.replace("%s", page);

  try {
    return readFileSync(path, "utf8");
  } catch {
    return null;
  }
};

const LOCALE_FILE_EXPORT = /export const (\w+)/;

/**
 * Locale files are the source of truth, not the current index.ts. Reading them
 * keeps the generator idempotent: running it twice must not collapse the
 * loaders back to English-only.
 */
const readLocaleExport = (page, locale) => {
  const path = join(pagesDir, page, `${locale}.ts`);

  try {
    const source = readFileSync(path, "utf8");
    const match = source.match(LOCALE_FILE_EXPORT);

    return match?.[1] ?? null;
  } catch {
    return null;
  }
};

const parseExisting = (page, source) => {
  const namedExports = new Map();

  for (const locale of LOCALES) {
    const exported = readLocaleExport(page, locale);

    if (exported) {
      namedExports.set(locale, { exported, local: exported });
    }
  }

  const typeMatch = source.match(/import type \{ (\w+) \} from "\.\/en";/);
  const getterMatch = source.match(/export const (get\w+)/);
  const getterName = getterMatch?.[1] ?? null;

  if (!typeMatch || !getterName) {
    throw new Error("Unrecognised page index shape");
  }

  return {
    getterName,
    namedExports,
    typeName: typeMatch[1]
  };
};

const toPascalBase = (getterName) =>
  getterName.replace(/^get/, "").replace(/Page$/, "");

/** Biome owns layout; keep the generated files formatted so CI diff is clean. */
const formatWithBiome = () => {
  try {
    execFileSync(
      join(root, "node_modules", ".bin", "biome"),
      ["format", "--write", pagesDir],
      { stdio: "ignore" }
    );
  } catch {
    // Formatting is cosmetic; the structural check below is the real gate.
  }
};

/**
 * Structural gate instead of a byte comparison. It fails when a page index
 * regresses to bundling every locale, which is the only thing this generator
 * exists to prevent.
 */
const verifyIndex = (source, page, { namedExports }) => {
  const problems = [];

  if (!/from "\.\/en"/.test(source)) {
    problems.push("English content is not statically imported");
  }

  if (!/createPageContent</.test(source)) {
    problems.push("does not use createPageContent");
  }

  if (page === "howItWorks" && !/normalize:/.test(source)) {
    problems.push("missing the summary normalize hook");
  }

  for (const locale of LOCALES) {
    if (locale === "en") {
      continue;
    }

    const entry = namedExports.get(locale);

    // Pages with partial translations (e.g. `developer`: en + tr) intentionally
    // fall back to English; tsc enforces that every locale still has a loader.
    if (!entry) {
      continue;
    }

    const staticImport = new RegExp(
      `import\\s*\\{[^}]*\\}\\s*from\\s*"\\./${locale}"`
    );

    if (staticImport.test(source)) {
      problems.push(
        `locale ${locale} is statically imported (ships with the chunk)`
      );
    }

    if (!source.includes(`import("./${locale}")`)) {
      problems.push(`locale ${locale} has no dynamic loader`);
    }
  }

  return problems;
};

/** Pages whose loader needs a shape fix applied before the content is cached. */
const NORMALIZERS = {
  howItWorks: `  normalize: (page) => ({
    ...page,
    sections: {
      ...page.sections,
      summary: page.sections.summary ?? howItWorksContentEn.sections.summary
    }
  }),`
};

const buildIndex = (page, { namedExports, typeName, getterName }) => {
  const base = toPascalBase(getterName);
  const contentName = `${base.charAt(0).toLowerCase()}${base.slice(1)}Content`;
  const englishImport = namedExports.get("en");

  if (!englishImport) {
    throw new Error(`${page}: missing English export`);
  }

  const loaderLines = LOCALES.map((locale) => {
    if (locale === "en") {
      return `    en: () => Promise.resolve(${contentName}En)`;
    }

    const entry = namedExports.get(locale);

    if (!entry) {
      return `    ${locale}: () => Promise.resolve(${contentName}En)`;
    }

    return `    ${locale}: () =>\n      import("./${locale}").then((module) => module.${entry.exported})`;
  });

  return `import type { Locale } from "@/i18n/types";
import { createPageContent } from "@/i18n/locales/pages/pageContent";
import { ${englishImport.exported} as ${contentName}En } from "./en";
import type { ${typeName} } from "./en";

export type { ${typeName} };

/** Only English ships in the page chunk; the rest load with the route. */
export const ${contentName} = createPageContent<${typeName}>({
  fallback: ${contentName}En,
${NORMALIZERS[page] ? `${NORMALIZERS[page]}\n` : ""}  loaders: {
${loaderLines.join(",\n")}
  }
});

export const ${getterName} = (locale: Locale): ${typeName} =>
  ${contentName}.get(locale);
`;
};

let failures = 0;

for (const page of PAGES) {
  const existing = readExisting(page);

  if (existing === null) {
    console.error(`missing index for ${page}`);
    failures += 1;
    continue;
  }

  const parsed = parseExisting(page, existing);

  if (isCheck) {
    // Compare structure, not bytes: Biome owns formatting, so a formatted file
    // must stay "clean" here even though the generator emits unformatted code.
    const problems = verifyIndex(existing, page, parsed);

    if (problems.length === 0) {
      console.log(`${page}: ok`);
      continue;
    }

    for (const problem of problems) {
      console.error(`${page}: ${problem}`);
    }

    failures += 1;
    continue;
  }

  const next = buildIndex(page, parsed);

  if (existing === next) {
    console.log(`${page}: unchanged`);
    continue;
  }

  writeFileSync(INDEX_PATH.replace("%s", page), next);
  formatWithBiome();

  console.log(`${page}: rewritten`);
}

if (failures > 0) {
  process.exit(1);
}
