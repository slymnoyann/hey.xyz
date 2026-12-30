import { afterEach, describe, expect, it } from "vitest";
import {
  readServerViewSeededEarningsWei,
  readServerViewSeededPinnedPostId,
  readServerViewSeededPremiumTier,
  readServerViewSeededTranslation,
  readServerViewSeededViewCounts,
  type ServerViewSeed
} from "./serverViewSeed";

const setSeed = (seed: ServerViewSeed | undefined) => {
  const g = globalThis as typeof globalThis & {
    window?: { __HEY_SV_SEED__?: ServerViewSeed };
  };
  if (seed === undefined) {
    if (g.window) {
      delete g.window.__HEY_SV_SEED__;
    }
    return;
  }
  g.window ??= {};
  g.window.__HEY_SV_SEED__ = seed;
};

describe("serverViewSeed", () => {
  afterEach(() => {
    setSeed(undefined);
  });

  it("reads earnings wei, premium tiers, view counts, pinned post, and translations", () => {
    setSeed({
      e: { "0xabc": "76445000000000000000" },
      p: { "0xabc": 2, "0xdef": 0 },
      pin: { "0xabc": "1234567890" },
      tr: { tr: { "Hello world": "Merhaba dünya" } },
      v: { p1: 42, p2: 0 }
    });

    expect(readServerViewSeededEarningsWei("0xABC")).toBe(
      76445000000000000000n
    );
    expect(readServerViewSeededEarningsWei("0x000")).toBeUndefined();

    const proTier = readServerViewSeededPremiumTier("0xABC");
    expect(proTier?.tier).toBe(2);
    expect((proTier?.expiry ?? 0n) > 0n).toBe(true);

    const noneTier = readServerViewSeededPremiumTier("0xDEF");
    expect(noneTier).toEqual({ expiry: 0n, tier: 0 });
    expect(readServerViewSeededPremiumTier("0x000")).toBeUndefined();

    expect(readServerViewSeededViewCounts()).toEqual({ p1: 42, p2: 0 });
    expect(readServerViewSeededPinnedPostId("0xABC")).toBe(1234567890n);
    expect(readServerViewSeededTranslation("  Hello world  ", "tr")).toBe(
      "Merhaba dünya"
    );
    expect(readServerViewSeededTranslation("Hello world", "en")).toBeNull();
  });

  it("ignores malformed or empty seed values safely", () => {
    setSeed({
      e: { "0xabc": "not-a-number", "0xzero": "0" },
      p: { "0xbad": 99 },
      pin: { "0xabc": "0" },
      tr: { tr: { Hi: "   " } },
      v: { p1: -5 }
    });

    expect(readServerViewSeededEarningsWei("0xabc")).toBeUndefined();
    expect(readServerViewSeededEarningsWei("0xzero")).toBeUndefined();
    expect(readServerViewSeededPremiumTier("0xbad")).toBeUndefined();
    expect(readServerViewSeededPinnedPostId("0xabc")).toBeUndefined();
    expect(readServerViewSeededTranslation("Hi", "tr")).toBeNull();
    expect(readServerViewSeededViewCounts()).toEqual({});
  });
});
