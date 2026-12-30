import { unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PRERENDER_STYLE_CSS } from "../server/og/prerenderShell.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// Keep crawler-only styles available for SSR inject; remove client cold-boot JS.
writeFileSync(
  join(root, "public/hey-prerender.css"),
  `${PRERENDER_STYLE_CSS}\n`
);

const coldBootJs = join(root, "public/hey-prerender-cold-boot.js");
try {
  unlinkSync(coldBootJs);
} catch {
  // already absent
}

console.log("Prerender CSS synced; cold-boot JS removed");
