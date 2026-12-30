#!/usr/bin/env node
/**
 * Fails when source code reaches a big package through a bare dynamic import
 * such as `await import("viem")`.
 *
 * A bare dynamic import of a package the app already imports statically resolves
 * to the module that static importer lives in — in production that is the
 * collapsed initial chunk, whose exports exist only under mangled names. The
 * namespace therefore has no `createWalletClient` key, and destructuring it
 * yields `undefined`, which throws `TypeError: i is not a function` at the call
 * site. Post creation on hey.xyz hit exactly that: `createSignlessWalletClient`
 * destructured `createWalletClient` from `import("viem")`, so every prepaid-first
 * post failed with an error no user or log could attribute.
 *
 * A source module that only this dynamic import reaches becomes its own chunk,
 * and its exports keep their real names. `@/helpers/viemPublicClientLite` and
 * `@/helpers/viemSignlessClientLite` are those modules, so the dynamic import
 * pays for exactly the surface it needs instead of the whole package graph.
 *
 * `typeof import("viem")` is type-only and erased, so it is allowed.
 *
 * Usage: node script/check-dynamic-import-contract.mjs
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sourceDirs = ["src", "server", "supabase/functions"];
const sourceExtensions = /\.(ts|tsx|mts|js|jsx)$/;
const skipFiles = /\.(test|spec)\.(ts|tsx|mts|js|jsx)$/;

/** Packages whose root module must only be reached through a facade module. */
const facadeOnlyPackages = new Map([
  [
    "viem",
    "@/helpers/viemPublicClientLite (reads) or @/helpers/viemSignlessClientLite (writes)"
  ]
]);

const dynamicImportPattern = /import\(\s*["']([^"']+)["']\s*\)/g;

/** Doc comments name the bad pattern on purpose; only real code is checked. */
const stripComments = (text) =>
  text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/[^\n]*/g, "$1");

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

let scannedFiles = 0;
const violations = [];

for (const sourceDir of sourceDirs) {
  for (const file of collectFiles(join(root, sourceDir))) {
    scannedFiles += 1;
    const text = stripComments(readFileSync(file, "utf8"));

    for (const match of text.matchAll(dynamicImportPattern)) {
      const specifier = match[1];
      const facade = facadeOnlyPackages.get(specifier);

      if (!facade) {
        continue;
      }

      const prefix = text.slice(Math.max(0, match.index - 7), match.index);

      if (/typeof\s+$/.test(prefix)) {
        continue;
      }

      violations.push({
        facade,
        file: relative(root, file),
        specifier
      });
    }
  }
}

if (violations.length === 0) {
  console.log(
    `Dynamic import contract OK — ${scannedFiles} files, no bare dynamic import of a facade-only package.`
  );
  process.exit(0);
}

console.error(`Dynamic import contract: ${violations.length} violation(s).\n`);

for (const violation of violations) {
  console.error(
    `[bare dynamic import] ${violation.file} — import("${violation.specifier}")`
  );
  console.error(`  Import ${violation.facade} instead.`);
}

console.error(
  "\nA bare import resolves to the chunk the static importer lives in, whose exports are mangled names in production."
);
process.exit(1);
