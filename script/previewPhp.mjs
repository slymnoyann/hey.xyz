#!/usr/bin/env node
/**
 * Local PHP preview of the production `dist/` tree.
 *
 * Usage:
 *   pnpm build && pnpm preview:php
 *
 * Serves http://127.0.0.1:4789 via `server/phpPerfRouter.php` (same path as
 * `perf:baseline`). Use this to verify lang/class boot cookies, guest-only
 * early-feed, /terms, and 404 status.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.HEY_PHP_PREVIEW_PORT || 4789);
const DIST = resolve(ROOT, "dist");

if (!existsSync(resolve(DIST, "index.html"))) {
  console.error("dist/ missing — run `pnpm build` first.");
  process.exit(1);
}

const child = spawn(
  "php",
  [
    "-S",
    `127.0.0.1:${PORT}`,
    "-t",
    DIST,
    resolve(ROOT, "server/phpPerfRouter.php")
  ],
  { cwd: ROOT, stdio: "inherit" }
);

console.log(`PHP preview: http://127.0.0.1:${PORT}/`);
console.log("Checks: /  /terms  /this-route-should-404");

const shutdown = () => {
  child.kill("SIGTERM");
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
