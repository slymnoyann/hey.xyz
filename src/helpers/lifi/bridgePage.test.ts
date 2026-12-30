import { describe, expect, it } from "vitest";
import {
  BRIDGE_INDEX_META,
  BRIDGE_NETWORKS,
  findBridgeNetwork,
  toBridgeSlug
} from "@/helpers/lifi/bridgePage";

const assertCopyRange = (title: string, description: string) => {
  expect(title.length).toBeGreaterThanOrEqual(30);
  expect(title.length).toBeLessThanOrEqual(60);
  expect(description.length).toBeGreaterThanOrEqual(50);
  expect(description.length).toBeLessThanOrEqual(160);
};

describe("bridge network pages", () => {
  it("keeps every title and description inside the SEO character range", () => {
    assertCopyRange(BRIDGE_INDEX_META.title, BRIDGE_INDEX_META.description);
    expect(BRIDGE_INDEX_META.title).toBe("Bridge and swap tokens across Hey");

    for (const network of BRIDGE_NETWORKS) {
      assertCopyRange(network.title, network.description);
      expect(network.title).toBe(
        `${network.name} Bridge and swap tokens on Hey`
      );
      expect(
        network.description.startsWith(`${network.name} Bridge and swap`)
      ).toBe(true);
      expect(network.slug).toBe(toBridgeSlug(network.name));
    }
  });

  it("uses Lens gas token copy and Base USDC copy", () => {
    const lens = findBridgeNetwork("lens");
    const base = findBridgeNetwork("base");

    expect(lens?.nativeSymbol).toBe("GHO");
    expect(lens?.title).toBe("Lens Bridge and swap tokens on Hey");
    expect(lens?.description).toContain("GHO, the Lens gas token");
    expect(base?.title).toBe("Base Bridge and swap tokens on Hey");
    expect(base?.description).toContain("USDC on Base");
    expect(new Set(BRIDGE_NETWORKS.map((network) => network.slug)).size).toBe(
      BRIDGE_NETWORKS.length
    );
  });
});
