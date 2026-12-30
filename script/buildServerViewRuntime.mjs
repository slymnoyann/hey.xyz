/**
 * Bundles src/serverView/runtime.ts into the small classic script PHP inlines
 * after the server view (tmp/server-view/runtime.js, shipped as
 * dist/og/server-view/runtime.js).
 */
import { spawnSync } from "node:child_process";
import { statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outfile = join(root, "tmp", "server-view", "runtime.js");
const result = spawnSync(
  join(root, "node_modules", ".bin", "esbuild"),
  [
    join(root, "src", "serverView", "runtime.ts"),
    "--bundle",
    "--format=iife",
    "--minify",
    "--legal-comments=none",
    "--target=chrome109,firefox114,safari16.4",
    "--log-level=warning",
    "--define:import.meta.env={}",
    // franc-min (160 KB) loads lazily in the app, so React's first paint decides
    // without it; the runtime does the same.
    `--alias:franc-min=${join(root, "script", "serverView", "francNotLoaded.mjs")}`,
    `--alias:@/helpers/cn=${join(root, "script", "serverView", "cnJoin.mjs")}`,
    `--outfile=${outfile}`
  ],
  { encoding: "utf8", stdio: "inherit" }
);

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

console.log(
  `server view runtime: ${(statSync(outfile).size / 1024).toFixed(1)} KB`
);
