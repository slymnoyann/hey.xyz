import { createHash } from "node:crypto";

/**
 * `script-src` in `public/.htaccess` is static, so every inline script in the
 * built document has to be listed by hash. Editing an inline script (or adding
 * a Vite plugin that injects one) silently invalidates its hash and the script
 * stops running in production while `vite dev` still works. These helpers let
 * the build recompute the list instead of relying on a hand-maintained copy.
 */
const SCRIPT_TAG_PATTERN = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
const HASH_TOKEN_PATTERN = /sha256-[A-Za-z0-9+/=]+/g;
const HASH_RUN_PATTERN = /(?:'sha256-[A-Za-z0-9+/=]+'[ \t]*)+/g;
const SITE_URL_PLACEHOLDER = "%SITE_URL%";

export const computeScriptHash = (body) =>
  `sha256-${createHash("sha256").update(body, "utf8").digest("base64")}`;

/** Bodies of every inline script (tags without `src`) in a document. */
export const collectInlineScriptBodies = (html) => {
  const bodies = [];

  for (const match of html.matchAll(SCRIPT_TAG_PATTERN)) {
    const attributes = match[1] ?? "";
    const body = match[2] ?? "";

    if (/\bsrc\s*=/i.test(attributes) || body.trim() === "") {
      continue;
    }

    bodies.push(body);
  }

  return bodies;
};

/**
 * Includes the pre-substitution hash too: PHP renders the shell from the same
 * source document, where `%SITE_URL%` may still be a literal placeholder.
 */
export const collectCspScriptHashes = (html, siteUrl) => {
  const hashes = new Set();

  for (const body of collectInlineScriptBodies(html)) {
    hashes.add(computeScriptHash(body));

    if (!siteUrl) {
      continue;
    }

    const placeholderBody = body.replaceAll(siteUrl, SITE_URL_PLACEHOLDER);
    if (placeholderBody !== body) {
      hashes.add(computeScriptHash(placeholderBody));
    }
  }

  return [...hashes].sort();
};

const quotedHashesInRun = (run) =>
  (run.match(HASH_TOKEN_PATTERN) ?? []).map((token) => `'${token}'`);

/**
 * Appends only the hashes a `script-src` hash run is missing, for every run in
 * the file. Existing entries are kept on purpose: hashes that belong to
 * PHP-rendered documents (this module does not read those) stay valid there.
 */
export const mergeScriptHashes = (policyText, hashes) => {
  const inserted = new Set();

  const text = policyText.replace(HASH_RUN_PATTERN, (run) => {
    const references = new Set(quotedHashesInRun(run));
    const additions = hashes
      .map((hash) => `'${hash}'`)
      .filter((reference) => !references.has(reference));

    if (additions.length === 0) {
      return run;
    }

    for (const addition of additions) {
      inserted.add(addition.slice(1, -1));
    }

    const trailing = run.endsWith(" ") ? " " : "";

    return `${[...quotedHashesInRun(run), ...additions].join(" ")}${trailing}`;
  });

  return { inserted: [...inserted].sort(), text };
};

/** Every hash that at least one `script-src` hash run in the file is missing. */
export const findMissingScriptHashes = (policyText, hashes) => {
  const missing = new Set();

  for (const run of policyText.match(HASH_RUN_PATTERN) ?? []) {
    const references = new Set(quotedHashesInRun(run));

    for (const hash of hashes) {
      if (!references.has(`'${hash}'`)) {
        missing.add(hash);
      }
    }
  }

  return [...missing].sort();
};
