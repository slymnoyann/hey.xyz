import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { BASE_RPC_URLS } from "@/data/rpcs";

describe("BASE_RPC_URLS", () => {
  it("keeps the official Base endpoint in the fallback list", () => {
    expect(BASE_RPC_URLS).toContain("https://mainnet.base.org");
  });

  it("puts the throttled official Base endpoint last", () => {
    expect(BASE_RPC_URLS[BASE_RPC_URLS.length - 1]).toBe(
      "https://mainnet.base.org"
    );
  });

  it("lists each endpoint once over https", () => {
    expect(new Set(BASE_RPC_URLS).size).toBe(BASE_RPC_URLS.length);

    for (const url of BASE_RPC_URLS) {
      expect(url.startsWith("https://")).toBe(true);
    }
  });

  /**
   * The browser walks this list, so a host missing from the document
   * `connect-src` is blocked before the request leaves, and every read piles
   * onto the throttled endpoint that does remain allowed.
   */
  it("allows every endpoint in the document connect-src policy", () => {
    const policyFiles = [
      "../../../public/.htaccess",
      "../../../public/og/bootstrap.php"
    ];

    for (const relativePath of policyFiles) {
      const source = readFileSync(
        fileURLToPath(new URL(relativePath, import.meta.url)),
        "utf8"
      );
      const connectSrc = source.match(/connect-src ([^;"]+)/)?.[1] ?? "";

      for (const url of BASE_RPC_URLS) {
        const origin = new URL(url).origin;

        expect(connectSrc, `${relativePath} allows ${origin}`).toContain(
          origin
        );
      }
    }
  });
});
