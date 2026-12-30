#!/usr/bin/env node
/**
 * Reports the cold-load static JS graph: every chunk the browser must fetch
 * before the entry module finishes executing.
 *
 * Only static imports are followed (`from"./x.js"` / bare `import"./x.js"`).
 * Dynamic `import("./x.js")` is intentionally ignored — those chunks load on
 * interaction or idle and do not belong to the cold path.
 *
 * Usage:
 *   node script/analyze-cold-graph.mjs
 *   node script/analyze-cold-graph.mjs --json
 *   node script/analyze-cold-graph.mjs --json --out cold-graph.json
 *   node script/analyze-cold-graph.mjs --baseline cold-graph.json
 *
 * Requires a prior `pnpm exec vite build` (or full `pnpm build`).
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(root, "dist");
const htmlPath = join(distDir, "index.html");

const SMALL_CHUNK_LIMIT_BYTES = 1024;
const TOP_CHUNK_COUNT = 10;

/**
 * Regression budget for the cold path. Measured baseline (2026-10-17):
 * 92 chunks / 276.7 KB gzip, 6 discovery waves. Thresholds carry headroom so
 * ordinary feature work does not break CI while a real cold-path regression
 * still does. Raise the constants together when the baseline intentionally grows.
 *
 * Waves matter more than chunk count: every extra wave is another round trip
 * before the last first-paint chunk is even discovered. Collapsing chunks
 * without reducing waves only shrinks the request count.
 */
const MAX_COLD_CHUNKS = 100;
/** Includes the guest early-feed rank/LCP chunk (~32 KB gz) on `/`. */
const MAX_COLD_GZIP_BYTES = 330 * 1024;
const MAX_COLD_WAVES = 7;

const args = process.argv.slice(2);

const readArgValue = (flag) => {
  const index = args.indexOf(flag);
  if (index === -1) {
    return null;
  }

  const value = args[index + 1];
  return value && !value.startsWith("--") ? value : null;
};

const wantsJson = args.includes("--json");
const wantsCheck = args.includes("--check");
const outPath = readArgValue("--out");
const baselinePath = readArgValue("--baseline");

if (!existsSync(htmlPath)) {
  console.error("Missing dist/index.html — run vite build first.");
  process.exit(1);
}

const toDistPath = (webPath) => join(distDir, webPath.replace(/^\/+/, ""));

// `PageLayout-C2XpR-uO.js` -> `PageLayout`. Hashes change on every build, so
// graphs are compared by logical chunk name instead of file name.
const toLogicalChunkName = (webPath) => {
  const fileName = webPath.split("/").pop() ?? "";
  const match = fileName.match(/^(.*)-[A-Za-z0-9_-]{8}\.js$/);
  return match ? match[1] : fileName.replace(/\.js$/, "");
};

const html = readFileSync(htmlPath, "utf8");

// Entry scripts are the module tags the HTML actually loads.
const entryPaths = [
  ...new Set(
    [...html.matchAll(/<script[^>]*\bsrc="(\/assets\/[^"]+\.js)"/g)].map(
      (match) => match[1]
    )
  )
];

if (entryPaths.length === 0) {
  console.error("No module entry script found in dist/index.html.");
  process.exit(1);
}

// `from"./x.js"` (import/export) and bare `import"./x.js"`.
// `import("./x.js")` does not match because a quote must follow the keyword.
const STATIC_FROM_IMPORT = /\bfrom\s*"\.\/([^"]+\.js)"/g;
const STATIC_BARE_IMPORT = /(?:^|[;}])\s*import\s*"\.\/([^"]+\.js)"/g;

const resolveAsset = (fromPath, specifier) => {
  const base = dirname(fromPath);
  return join(base, specifier).replace(/\\/g, "/");
};

const measure = (filePath) => {
  const buffer = readFileSync(filePath);
  return {
    gzipBytes: gzipSync(buffer).length,
    rawBytes: buffer.length
  };
};

const seen = new Map();
const edges = new Map();
const queue = [...entryPaths];

while (queue.length > 0) {
  const webPath = queue.shift();

  if (seen.has(webPath)) {
    continue;
  }

  const filePath = toDistPath(webPath);

  if (!existsSync(filePath)) {
    seen.set(webPath, { gzipBytes: 0, rawBytes: 0 });
    edges.set(webPath, []);
    continue;
  }

  seen.set(webPath, measure(filePath));

  const code = readFileSync(filePath, "utf8");
  const children = [];

  for (const pattern of [STATIC_FROM_IMPORT, STATIC_BARE_IMPORT]) {
    pattern.lastIndex = 0;

    for (const match of code.matchAll(pattern)) {
      const child = resolveAsset(webPath, match[1]);

      children.push(child);
      queue.push(child);
    }
  }

  edges.set(webPath, [...new Set(children)]);
}

/**
 * A chunk is fetched as soon as its first importer executes, so its wave is
 * the shortest import distance from an entry (BFS), not the longest. The graph
 * height — the deepest such distance — is how many sequential discovery round
 * trips a cold load needs when modulepreload does not cover the chunk.
 */
const waveByPath = new Map();
const parentByPath = new Map();
const depthQueue = entryPaths.map((webPath) => [webPath, 0]);
const depthSeen = new Set();

for (let index = 0; index < depthQueue.length; index += 1) {
  const [webPath, wave] = depthQueue[index];

  if (depthSeen.has(webPath)) {
    continue;
  }

  depthSeen.add(webPath);
  waveByPath.set(webPath, wave);

  for (const child of edges.get(webPath) ?? []) {
    if (depthSeen.has(child)) {
      continue;
    }

    parentByPath.set(child, webPath);
    depthQueue.push([child, wave + 1]);
  }
}

const paths = [...seen.keys()];
const waveCount = paths.reduce(
  (maximum, webPath) => Math.max(maximum, (waveByPath.get(webPath) ?? 0) + 1),
  0
);
const deepestPath = paths.reduce(
  (deepest, webPath) =>
    (waveByPath.get(webPath) ?? 0) > (waveByPath.get(deepest) ?? 0)
      ? webPath
      : deepest,
  paths[0]
);
const deepestChain = [];

for (
  let webPath = deepestPath;
  webPath && !deepestChain.includes(webPath);
  webPath = parentByPath.get(webPath)
) {
  deepestChain.unshift(webPath);
}

const waveHistogram = [];

for (const [webPath, wave] of waveByPath) {
  const size = seen.get(webPath) ?? { gzipBytes: 0, rawBytes: 0 };
  const row = waveHistogram[wave] ?? { chunks: 0, gzipBytes: 0, wave };

  row.chunks += 1;
  row.gzipBytes += size.gzipBytes;
  waveHistogram[wave] = row;
}

const waves = waveHistogram.filter(Boolean);

const chunks = [...seen.entries()]
  .map(([webPath, size]) => ({
    gzipBytes: size.gzipBytes,
    // Build hashes change on every compile; compare graphs by logical name.
    logicalName: toLogicalChunkName(webPath),
    name: webPath.split("/").pop(),
    path: webPath,
    rawBytes: size.rawBytes,
    wave: waveByPath.get(webPath) ?? 0
  }))
  .sort((left, right) => right.gzipBytes - left.gzipBytes);

const totals = chunks.reduce(
  (accumulator, chunk) => ({
    gzipBytes: accumulator.gzipBytes + chunk.gzipBytes,
    rawBytes: accumulator.rawBytes + chunk.rawBytes
  }),
  { gzipBytes: 0, rawBytes: 0 }
);

const smallChunkCount = chunks.filter(
  (chunk) => chunk.gzipBytes < SMALL_CHUNK_LIMIT_BYTES
).length;

const report = {
  chunkCount: chunks.length,
  chunks,
  deepestChain: deepestChain.map(toLogicalChunkName),
  entryPaths,
  generatedAt: new Date().toISOString(),
  gzipBytes: totals.gzipBytes,
  rawBytes: totals.rawBytes,
  smallChunkCount,
  waveCount,
  waves
};

const formatBytes = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

// Module reordering moves a few bytes between chunks on unrelated edits.
const CHUNK_SIZE_NOISE_FLOOR_BYTES = 128;

if (baselinePath) {
  if (!existsSync(baselinePath)) {
    console.error(`Baseline not found: ${baselinePath}`);
    process.exit(1);
  }

  const baseline = JSON.parse(readFileSync(baselinePath, "utf8"));

  const summarizeByLogicalName = (rows) => {
    const summary = new Map();

    for (const row of rows ?? []) {
      const key = row.logicalName ?? toLogicalChunkName(row.path ?? "");
      const current = summary.get(key) ?? { chunkCount: 0, gzipBytes: 0 };
      summary.set(key, {
        chunkCount: current.chunkCount + 1,
        gzipBytes: current.gzipBytes + (row.gzipBytes ?? 0)
      });
    }

    return summary;
  };

  const baselineByName = summarizeByLogicalName(baseline.chunks);
  const currentByName = summarizeByLogicalName(chunks);

  const removed = [];
  const added = [];
  const changed = [];

  for (const [name, before] of baselineByName) {
    const after = currentByName.get(name);

    if (!after) {
      removed.push({ gzipBytes: before.gzipBytes, name });
      continue;
    }

    if (after.gzipBytes !== before.gzipBytes) {
      const delta = after.gzipBytes - before.gzipBytes;

      if (Math.abs(delta) >= CHUNK_SIZE_NOISE_FLOOR_BYTES) {
        changed.push({ gzipBytes: delta, name });
      }
    }
  }

  for (const [name, after] of currentByName) {
    if (!baselineByName.has(name)) {
      added.push({ gzipBytes: after.gzipBytes, name });
    }
  }

  const bySize = (left, right) => right.gzipBytes - left.gzipBytes;

  report.baseline = {
    addedChunks: added.sort(bySize),
    changedChunks: changed.sort(bySize),
    chunkCountDelta: report.chunkCount - (baseline.chunkCount ?? 0),
    gzipBytesDelta: report.gzipBytes - (baseline.gzipBytes ?? 0),
    rawBytesDelta: report.rawBytes - (baseline.rawBytes ?? 0),
    removedChunks: removed.sort(bySize),
    waveCountDelta:
      typeof baseline.waveCount === "number"
        ? report.waveCount - baseline.waveCount
        : null
  };
}

if (wantsJson) {
  const json = `${JSON.stringify(report, null, 2)}\n`;

  if (outPath) {
    writeFileSync(outPath, json);
    console.error(`Wrote ${outPath}`);
  } else {
    process.stdout.write(json);
  }
} else {
  console.log("cold static JS graph");
  console.log(`  entry: ${entryPaths.join(", ")}`);
  console.log(`  chunks: ${report.chunkCount}`);
  console.log(
    `  waves: ${report.waveCount} (first-paint discovery round trips)`
  );
  console.log(`  raw: ${formatBytes(report.rawBytes)}`);
  console.log(`  gzip: ${formatBytes(report.gzipBytes)}`);
  console.log(
    `  under ${formatBytes(SMALL_CHUNK_LIMIT_BYTES)} gz: ${smallChunkCount} chunks`
  );
  console.log("  per wave:");
  for (const wave of waves) {
    console.log(
      `    ${String(wave.wave).padStart(2)}  ${String(wave.chunks).padStart(3)} chunks  ${formatBytes(wave.gzipBytes).padStart(9)} gz`
    );
  }
  console.log("  deepest chain:");
  for (const [index, name] of report.deepestChain.entries()) {
    console.log(`    ${index === 0 ? ">" : "-"} ${name}`);
  }
  console.log(`  largest ${TOP_CHUNK_COUNT}:`);

  for (const chunk of chunks.slice(0, TOP_CHUNK_COUNT)) {
    console.log(
      `    ${formatBytes(chunk.gzipBytes).padStart(9)} gz  ${chunk.name}`
    );
  }

  if (report.baseline) {
    const { baseline: diff } = report;
    const baselineGzip = report.gzipBytes - diff.gzipBytesDelta;
    const percentDelta = baselineGzip
      ? `${((diff.gzipBytesDelta / baselineGzip) * 100).toFixed(1)}%`
      : "n/a";

    console.log("against baseline");
    console.log(
      `  chunks: ${diff.chunkCountDelta >= 0 ? "+" : ""}${diff.chunkCountDelta}`
    );
    console.log(
      `  gzip: ${diff.gzipBytesDelta >= 0 ? "+" : ""}${formatBytes(diff.gzipBytesDelta)} (${percentDelta})`
    );

    console.log(`  removed (${diff.removedChunks.length}):`);
    for (const chunk of diff.removedChunks) {
      console.log(
        `    - ${formatBytes(chunk.gzipBytes).padStart(9)}  ${chunk.name}`
      );
    }

    console.log(`  added (${diff.addedChunks.length}):`);
    for (const chunk of diff.addedChunks) {
      console.log(
        `    + ${formatBytes(chunk.gzipBytes).padStart(9)}  ${chunk.name}`
      );
    }

    if (diff.changedChunks.length > 0) {
      console.log(`  resized (${diff.changedChunks.length}):`);
      for (const chunk of diff.changedChunks) {
        const sign = chunk.gzipBytes >= 0 ? "+" : "";
        console.log(
          `    ~ ${sign}${formatBytes(chunk.gzipBytes).padStart(8)}  ${chunk.name}`
        );
      }
    }
  }
}

if (wantsCheck) {
  const violations = [];

  if (report.chunkCount > MAX_COLD_CHUNKS) {
    violations.push(
      `chunk count ${report.chunkCount} exceeds budget ${MAX_COLD_CHUNKS}`
    );
  }

  if (report.gzipBytes > MAX_COLD_GZIP_BYTES) {
    violations.push(
      `gzip ${formatBytes(report.gzipBytes)} exceeds budget ${formatBytes(MAX_COLD_GZIP_BYTES)}`
    );
  }

  if (report.waveCount > MAX_COLD_WAVES) {
    violations.push(
      `discovery waves ${report.waveCount} exceed budget ${MAX_COLD_WAVES}`
    );
  }

  if (violations.length > 0) {
    console.error("\nCold path grew past its budget:");
    for (const violation of violations) {
      console.error(`  ${violation}`);
    }
    console.error(
      "Move the new code behind a dynamic import, shorten the deepest static import chain, or raise MAX_COLD_* in script/analyze-cold-graph.mjs if the growth is intentional."
    );
    process.exit(1);
  }

  console.log(
    `\nCold graph within budget (${report.chunkCount}/${MAX_COLD_CHUNKS} chunks, ${report.waveCount}/${MAX_COLD_WAVES} waves, ${formatBytes(report.gzipBytes)}/${formatBytes(MAX_COLD_GZIP_BYTES)} gzip).`
  );
}
