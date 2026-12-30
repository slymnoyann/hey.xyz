#!/usr/bin/env node
/**
 * Task 3 / 11b gate: the early-feed entry must not pull React or Apollo.
 *
 * Walks static imports from the built early-feed (or entry) chunk named in
 * dist/index.html. Fails when react / @apollo/client appear in that subgraph,
 * or when the entry gzip exceeds the soft budget.
 *
 * Usage: node script/check-early-feed-graph.mjs
 * Requires a prior vite build.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(root, "dist");
const htmlPath = join(distDir, "index.html");
const MAX_EARLY_GZIP_BYTES = 40 * 1024;
const FORBIDDEN = [
  /\/react(-dom)?-/,
  /\/apollo-/,
  /@apollo\/client/,
  /react-dom/
];

if (!existsSync(htmlPath)) {
  console.error("Missing dist/index.html — run vite build first.");
  process.exit(1);
}

const html = readFileSync(htmlPath, "utf8");
const entryScripts = [
  ...html.matchAll(/<script[^>]*\btype="module"[^>]*\bsrc="([^"]+)"/g)
].map((match) => match[1]);

const earlyHref =
  entryScripts.find((href) =>
    /earlyFeed|early-feed|earlyDiscover/i.test(href)
  ) ??
  entryScripts.find((href) => {
    const file = join(distDir, href.replace(/^\//, ""));
    if (!existsSync(file)) return false;
    const code = readFileSync(file, "utf8");
    return (
      code.includes("hey-early-discover") ||
      code.includes("__heyEarlyDiscoverFeed") ||
      code.includes("startEarlyDiscoverFeed")
    );
  });

if (!earlyHref) {
  console.error(
    "No early-feed entry script found in dist/index.html. Expected a module script that starts startEarlyDiscoverFeed."
  );
  process.exit(1);
}

const toDistPath = (webPath) => join(distDir, webPath.replace(/^\/+/, ""));
const importRe = /(?:from|import)\s*["'](\.?\.?\/[^"']+\.js)["']/g;

const visited = new Set();
const queue = [earlyHref];
let totalGzip = 0;

while (queue.length > 0) {
  const href = queue.pop();
  if (!href || visited.has(href)) continue;
  visited.add(href);

  const filePath = toDistPath(href);
  if (!existsSync(filePath)) continue;

  const source = readFileSync(filePath, "utf8");
  totalGzip += gzipSync(source).length;
  // Vite's preload list names the files of *dynamic* imports (earlyPostData on
  // a post page). Only the static graph has to stay free of React and Apollo.
  const code = source.replace(
    /__vite__mapDeps\.f=\[[^\]]*\]|m\.f=\[[^\]]*\]/g,
    ""
  );

  if (FORBIDDEN.some((pattern) => pattern.test(href) || pattern.test(code))) {
    console.error(`Early-feed graph includes forbidden vendor: ${href}`);
    process.exit(1);
  }

  let match;
  importRe.lastIndex = 0;
  while ((match = importRe.exec(code)) !== null) {
    const spec = match[1];
    const base = href.startsWith("/") ? href : `/${href}`;
    const resolved = new URL(spec, `https://example.local${base}`).pathname;
    if (!visited.has(resolved)) {
      queue.push(resolved);
    }
  }
}

console.log(`early-feed chunks: ${visited.size}`);
console.log(`early-feed gzip (sum): ${(totalGzip / 1024).toFixed(1)} KB`);
console.log(`early entry: ${earlyHref}`);

if (totalGzip > MAX_EARLY_GZIP_BYTES) {
  console.error(
    `Early-feed gzip ${totalGzip} exceeds budget ${MAX_EARLY_GZIP_BYTES} (${MAX_EARLY_GZIP_BYTES / 1024} KB).`
  );
  process.exit(1);
}

console.log(
  "early-feed graph OK (no react/apollo vendors; under gzip budget)."
);
