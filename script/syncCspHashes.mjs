import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  collectCspScriptHashes,
  findMissingScriptHashes,
  mergeScriptHashes
} from "../server/cspHashes.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const isCheckMode = process.argv.includes("--check");

const CSP_FILES = [
  "public/.htaccess",
  "dist/.htaccess",
  "public/og/bootstrap.php",
  "dist/og/bootstrap.php"
];

const resolveSiteUrl = () => {
  const fromEnv = process.env.VITE_SITE_URL;
  if (fromEnv) {
    return fromEnv.replace(/\/$/, "");
  }

  try {
    const envFile = readFileSync(join(root, ".env"), "utf8");
    const match = /^\s*VITE_SITE_URL\s*=\s*(.+?)\s*$/m.exec(envFile);
    if (match) {
      return match[1].replace(/^["']|["']$/g, "").replace(/\/$/, "");
    }
  } catch {
    // No .env: fall back to the same default as vite.config.mjs.
  }

  return "https://hey.xyz";
};

// Both documents matter. `dist/index.html` has %SITE_URL% resolved and carries
// scripts injected by Vite plugins; the source `index.html` is the only thing a
// dev running this before a build has touched. Union: an extra allowed hash is
// harmless, a missing one silently disables a script.
const DOCUMENT_PATHS = ["index.html", "dist/index.html"];

const documentPaths = DOCUMENT_PATHS.map((candidate) =>
  join(root, candidate)
).filter((candidate) => existsSync(candidate));

if (documentPaths.length === 0) {
  console.error("sync-csp-hashes: no index.html found");
  process.exit(1);
}

const siteUrl = resolveSiteUrl();
const hashes = [
  ...new Set(
    documentPaths.flatMap((documentPath) =>
      collectCspScriptHashes(readFileSync(documentPath, "utf8"), siteUrl)
    )
  )
].sort();
const staleTargets = [];

for (const relativePath of CSP_FILES) {
  const absolutePath = join(root, relativePath);

  if (!existsSync(absolutePath)) {
    continue;
  }

  const policyText = readFileSync(absolutePath, "utf8");

  if (isCheckMode) {
    const missing = findMissingScriptHashes(policyText, hashes);

    if (missing.length > 0) {
      staleTargets.push({ missing, relativePath });
    }

    continue;
  }

  const { inserted, text } = mergeScriptHashes(policyText, hashes);

  if (inserted.length === 0) {
    continue;
  }

  writeFileSync(absolutePath, text);
  console.log(`sync-csp-hashes: +${inserted.length} ${relativePath}`);
}

if (isCheckMode) {
  if (staleTargets.length === 0) {
    console.log("sync-csp-hashes: in sync");
    process.exit(0);
  }

  for (const { missing, relativePath } of staleTargets) {
    console.error(
      `sync-csp-hashes: ${relativePath} is missing ${missing.length} inline script hash(es):\n  ${missing.join("\n  ")}`
    );
  }

  console.error("Run `node script/syncCspHashes.mjs` after the build.");
  process.exit(1);
}
