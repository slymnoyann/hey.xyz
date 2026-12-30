#!/usr/bin/env node
/**
 * Fails when a file imports the same local module both statically and
 * dynamically. Rollup reports that as INEFFECTIVE_DYNAMIC_IMPORT and leaves the
 * module in the importer's chunk, so the `import()` pays a syntax cost and buys
 * no split. Fixing it is always a one-liner: reuse the static binding, or drop
 * the static import when the split is the point.
 *
 * `src/i18n/localeRegistry.ts` shipped with exactly this bug: English was
 * imported at the top for the synchronous registry and again through
 * `import("@/i18n/locales/en")`, which warned on every build.
 *
 * Rules:
 *  1. same-file dual import — one file imports a module both ways.
 *
 * Type-only imports are ignored: `import type` is erased, so it cannot pin a
 * module to the importer's chunk. Cross-file pairs are ignored too, because the
 * static importer usually sits in another chunk and the split still happens.
 *
 * Usage: node script/check-dual-imports.mjs
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sourceDirs = ["src", "server", "supabase/functions"];
const sourceExtensions = /\.(ts|tsx|mts|js|jsx)$/;
const skipFiles = /\.(test|spec)\.(ts|tsx|mts|js|jsx)$/;
const resolutionSuffixes = [
  "",
  ".ts",
  ".tsx",
  ".mts",
  ".js",
  ".jsx",
  ".json",
  "/index.ts",
  "/index.tsx",
  "/index.mts",
  "/index.js",
  "/index.jsx"
];

/** `[^;]*?` keeps a match inside one statement, so multi-line imports work. */
const staticImportPattern =
  /^[ \t]*(?:import|export)\b(?!\s*type\b)[^;]*?\bfrom\s*["']([^"']+)["']/gm;
const sideEffectImportPattern = /^[ \t]*import\s*["']([^"']+)["']/gm;
const dynamicImportPattern = /import\(\s*["']([^"']+)["']\s*\)/g;

const collectFiles = (directory, files = []) => {
  if (!existsSync(directory)) {
    return files;
  }

  for (const entry of readdirSync(directory)) {
    const absolutePath = join(directory, entry);
    const stat = statSync(absolutePath);

    if (stat.isDirectory()) {
      collectFiles(absolutePath, files);
      continue;
    }

    if (sourceExtensions.test(entry) && !skipFiles.test(entry)) {
      files.push(absolutePath);
    }
  }

  return files;
};

/** Resolves `@/` and relative specifiers; bare packages return null. */
const resolveSpecifier = (specifier, importer) => {
  let basePath;

  if (specifier.startsWith("@/")) {
    basePath = join(root, "src", specifier.slice(2));
  } else if (specifier.startsWith(".")) {
    basePath = resolve(dirname(importer), specifier);
  } else {
    return null;
  }

  for (const suffix of resolutionSuffixes) {
    const candidate = `${basePath}${suffix}`;

    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return candidate;
    }
  }

  return null;
};

const matchesOf = (text, pattern) => {
  pattern.lastIndex = 0;
  const specifiers = [];
  let match = pattern.exec(text);

  while (match) {
    specifiers.push(match[1]);
    match = pattern.exec(text);
  }

  return specifiers;
};

const staticImporters = new Map();
const dynamicImporters = new Map();

const record = (registry, target, importer) => {
  const importers = registry.get(target) ?? new Set();
  importers.add(importer);
  registry.set(target, importers);
};

let scannedFiles = 0;

for (const sourceDir of sourceDirs) {
  for (const file of collectFiles(join(root, sourceDir))) {
    scannedFiles += 1;
    const text = readFileSync(file, "utf8");

    for (const pattern of [staticImportPattern, sideEffectImportPattern]) {
      for (const specifier of matchesOf(text, pattern)) {
        const target = resolveSpecifier(specifier, file);

        if (target) {
          record(staticImporters, target, file);
        }
      }
    }

    for (const specifier of matchesOf(text, dynamicImportPattern)) {
      const target = resolveSpecifier(specifier, file);

      if (target) {
        record(dynamicImporters, target, file);
      }
    }
  }
}

const violations = [];

for (const [target, dynamicImportersOfTarget] of dynamicImporters) {
  const staticImportersOfTarget = staticImporters.get(target);

  if (!staticImportersOfTarget) {
    continue;
  }

  for (const importer of dynamicImportersOfTarget) {
    if (staticImportersOfTarget.has(importer)) {
      violations.push({
        file: relative(root, importer),
        target: relative(root, target)
      });
    }
  }
}

if (violations.length === 0) {
  console.log(
    `Dual imports OK — ${scannedFiles} files, no module imported both statically and dynamically.`
  );
  process.exit(0);
}

console.error(`Dual imports: ${violations.length} violation(s).\n`);

for (const violation of violations) {
  console.error(`[same-file dual import] ${violation.file}`);
  console.error(`  imports ${violation.target} both ways`);
}

console.error(
  "\nReuse the static binding, or drop the static import when the dynamic split is intended."
);
process.exit(1);
