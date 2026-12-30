import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  collectCspScriptHashes,
  computeScriptHash,
  findMissingScriptHashes,
  mergeScriptHashes
} from "./cspHashes.mjs";
import feedBootstrapPlugin from "./feedBootstrapPlugin.mjs";

const root = join(import.meta.dirname, "..");
const SITE_URL = "https://hey.xyz";
const POLICY_FILES = ["public/.htaccess", "public/og/bootstrap.php"];

const read = (relativePath) => readFileSync(join(root, relativePath), "utf8");

describe("computeScriptHash", () => {
  it("matches the CSP source-expression format", () => {
    expect(computeScriptHash("")).toBe(
      "sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU="
    );
  });
});

describe("collectCspScriptHashes", () => {
  it("hashes inline scripts and ignores external ones", () => {
    const hashes = collectCspScriptHashes(
      '<script>inline()</script><script src="/app.js"></script><script></script>',
      SITE_URL
    );

    expect(hashes).toEqual([computeScriptHash("inline()")]);
  });

  it("keeps the pre-substitution hash for inlined site urls", () => {
    expect(
      collectCspScriptHashes(`<script>{"url":"${SITE_URL}"}</script>`, SITE_URL)
    ).toEqual(
      [
        computeScriptHash('{"url":"%SITE_URL%"}'),
        computeScriptHash(`{"url":"${SITE_URL}"}`)
      ].sort()
    );
  });
});

describe("mergeScriptHashes", () => {
  const first = computeScriptHash("first()");
  const second = computeScriptHash("second()");

  it("appends missing hashes to every script-src run", () => {
    const policy = [
      `Header set Content-Security-Policy "script-src 'self' '${first}'; frame-ancestors 'self'"`,
      `Header set Content-Security-Policy "script-src 'self' '${first}'; frame-ancestors *"`
    ].join("\n");

    const { inserted, text } = mergeScriptHashes(policy, [first, second]);

    expect(inserted).toEqual([second]);
    expect(text.match(new RegExp(`'${second}'`, "g"))).toHaveLength(2);
  });

  it("is idempotent once every hash is present", () => {
    const policy = `script-src 'self' '${first}' '${second}'`;
    const once = mergeScriptHashes(policy, [first, second]);

    expect(once.inserted).toEqual([]);
    expect(once.text).toBe(policy);
    expect(findMissingScriptHashes(once.text, [first, second])).toEqual([]);
  });

  it("reports a dropped hash as drift", () => {
    expect(
      findMissingScriptHashes(`script-src 'self' '${first}'`, [first, second])
    ).toEqual([second]);
  });
});

describe("production script-src", () => {
  it("allows every inline script the built document ships", () => {
    const plugin = feedBootstrapPlugin();
    plugin.configResolved({ env: {} });

    const html = plugin.transformIndexHtml(read("index.html"));
    const hashes = collectCspScriptHashes(html, SITE_URL);

    expect(hashes.length).toBeGreaterThan(0);

    for (const policyFile of POLICY_FILES) {
      expect(findMissingScriptHashes(read(policyFile), hashes)).toEqual([]);
    }
  });
});
