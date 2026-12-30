#!/usr/bin/env node
/**
 * Reports modulepreload budget from dist/index.html and fails if blocked
 * critical-path chunks are still preloaded, or if preload drifts beyond the
 * allowlisted shell vendor cores.
 *
 * Usage: node script/check-js-preload-budget.mjs
 * Requires a prior `pnpm exec vite build` (or full `pnpm build`).
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const htmlPath = join(root, "dist", "index.html");

if (!existsSync(htmlPath)) {
  console.error("Missing dist/index.html — run vite build first.");
  process.exit(1);
}

const html = readFileSync(htmlPath, "utf8");
const hrefs = [...html.matchAll(/rel="modulepreload"[^>]+href="([^"]+)"/g)].map(
  (match) => match[1]
);

const allowedPatterns = [
  "/rolldown-runtime-",
  "/preload-helper-",
  "/react-vendor-",
  "/apollo-",
  "/indexer-",
  // Imported by the entry. Without these the browser finds them one
  // round trip later, after the entry has downloaded.
  "/early-feed-",
  "/query-vendor-"
];

/**
 * A `codeSplitting` group that captures `$initial` modules can inline the whole
 * shell into the entry and leave modulepreload empty. That passes every check
 * below while shipping dozens of render-blocking scripts, so guard the shape of
 * the entry document too.
 */
const MIN_MODULE_PRELOAD_COUNT = 4;
/** main + early-feed (+ optional preload-helper inline patterns). */
const MAX_ENTRY_SCRIPT_COUNT = 4;

const entryScripts = [
  ...html.matchAll(/<script[^>]*\bsrc="(\/assets\/[^"]+\.js)"/g)
].map((match) => match[1]);

const blockedPatterns = [
  "/ComposerSurface-",
  "/ModalComposer-",
  "/Video-",
  "/Audio-",
  "/player-",
  "/ReelsMediaLightbox-",
  "/ReelsVideoSlide-",
  "/Web3Provider-",
  "/Markup-",
  "/Follow-",
  "/FollowUnfollowButton-",
  "/Bio-",
  "/AccountPreview-",
  "/motion-",
  "/framer-motion-",
  "/motion-vendor-",
  "/prosekit-",
  "/Prosekit-",
  "/SIWXUtil-",
  "/acrossChains-",
  "/accounts-",
  "/TipMenu-",
  "/useTransactionLifecycle-",
  "/sendOrbSponsoredTransaction-",
  "/signlessTransactionSender-",
  "/writeContractSync-",
  "/signTypedData-",
  "/localBatchGatewayRequest-",
  "/hashTypedData-",
  "/zksync-",
  "/secp256k1-",
  "/viem-",
  "/chain-",
  "/LightBox-",
  "/isAddressEqual-",
  "/lazyLensPublicClient-",
  "/socialPaymentPostRuleLogSync-",
  "/premiumSubscription-",
  "/TokenizedStockCard-",
  "/TokenizedStockTradeDialog-",
  "/TokenizedStockTradePanel-",
  "/heic-to"
];

let totalBytes = 0;
const rows = [];

for (const href of hrefs) {
  const filePath = join(root, "dist", href.replace(/^\//, ""));
  const size = existsSync(filePath) ? statSync(filePath).size : 0;
  totalBytes += size;
  rows.push({ href, size });
}

rows.sort((a, b) => b.size - a.size);

const blockedViolations = hrefs.filter((href) =>
  blockedPatterns.some((pattern) => href.includes(pattern))
);
const allowlistViolations = hrefs.filter(
  (href) => !allowedPatterns.some((pattern) => href.includes(pattern))
);

console.log(`modulepreload count: ${hrefs.length}`);
console.log(
  `modulepreload bytes: ${totalBytes.toLocaleString()} (${(totalBytes / 1024 / 1024).toFixed(2)} MB)`
);
console.log("top 10:");
for (const row of rows.slice(0, 10)) {
  console.log(
    `  ${(row.size / 1024).toFixed(1).padStart(7)} KB  ${row.href.split("/").pop()}`
  );
}

if (blockedViolations.length > 0) {
  console.error("\nBlocked chunks still modulepreloaded:");
  for (const href of blockedViolations) {
    console.error(`  ${href}`);
  }
  process.exit(1);
}

if (allowlistViolations.length > 0) {
  console.error("\nmodulepreload outside shell vendor allowlist:");
  for (const href of allowlistViolations) {
    console.error(`  ${href}`);
  }
  process.exit(1);
}

if (hrefs.length < MIN_MODULE_PRELOAD_COUNT) {
  console.error(
    `\nmodulepreload count ${hrefs.length} is below the expected minimum of ${MIN_MODULE_PRELOAD_COUNT}.`
  );
  console.error(
    "A codeSplitting group probably captured the shell: check that the entry does not inline every initial module."
  );
  process.exit(1);
}

if (entryScripts.length > MAX_ENTRY_SCRIPT_COUNT) {
  console.error(
    `\nindex.html loads ${entryScripts.length} entry scripts (max ${MAX_ENTRY_SCRIPT_COUNT}):`
  );
  for (const href of entryScripts) {
    console.error(`  ${href}`);
  }
  console.error(
    "Too many render-blocking scripts compete with the LCP image. See docs/perf-js.md."
  );
  process.exit(1);
}

console.log("\nmodulepreload limited to shell vendor cores.");
