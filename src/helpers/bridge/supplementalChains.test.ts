import { describe, expect, it } from "vitest";
import { mergeBridgeChains } from "@/helpers/bridge/supplementalChains";
import type { GasZipChain } from "@/helpers/gaszip/types";
import {
  LIFI_NATIVE_TOKEN_ADDRESS,
  type LifiChain
} from "@/helpers/lifi/types";

const buildLifiChain = (id: number, name: string): LifiChain => ({
  blockExplorerUrl: "https://example.com",
  id,
  key: name.toLowerCase(),
  logoURI: null,
  mainnet: true,
  name,
  nativeToken: {
    address: LIFI_NATIVE_TOKEN_ADDRESS,
    chainId: id,
    coinKey: "ETH",
    decimals: 18,
    logoURI: null,
    name: "ETH",
    priceUSD: "2400",
    symbol: "ETH"
  },
  rpcUrl: null
});

const LENS_GAS_ZIP_CHAIN: GasZipChain = {
  chainId: 232,
  name: "Lens",
  priceUsd: 1.02,
  short: 442,
  symbol: "GHO"
};

describe("mergeBridgeChains", () => {
  it("appends Lens when LI.FI omits it", () => {
    const merged = mergeBridgeChains([buildLifiChain(8453, "Base")]);

    const lens = merged.find((chain) => chain.id === 232);

    expect(merged).toHaveLength(2);
    expect(lens?.name).toBe("Lens");
    expect(lens?.mainnet).toBe(true);
    expect(lens?.blockExplorerUrl).toBe("https://explorer.lens.xyz");
    expect(lens?.logoURI).toBe("/chains/lens.svg");
    expect(lens?.nativeToken?.symbol).toBe("GHO");
    expect(lens?.nativeToken?.address).toBe(LIFI_NATIVE_TOKEN_ADDRESS);
  });

  it("does not duplicate Lens when LI.FI lists it again", () => {
    const merged = mergeBridgeChains([buildLifiChain(232, "Lens Chain")]);

    expect(merged).toHaveLength(1);
    expect(merged[0]?.name).toBe("Lens Chain");
  });

  it("uses the Gas.zip price and name when available", () => {
    const merged = mergeBridgeChains([], new Map([[232, LENS_GAS_ZIP_CHAIN]]));
    const lens = merged.find((chain) => chain.id === 232);

    expect(lens?.nativeToken?.priceUSD).toBe("1.02");
    expect(lens?.name).toBe("Lens");
  });

  it("leaves the price empty without a Gas.zip entry", () => {
    const merged = mergeBridgeChains([]);
    const lens = merged.find((chain) => chain.id === 232);

    expect(lens?.nativeToken?.priceUSD).toBeNull();
  });

  it("keeps the LI.FI order and appends supplemental chains last", () => {
    const merged = mergeBridgeChains([
      buildLifiChain(8453, "Base"),
      buildLifiChain(42161, "Arbitrum")
    ]);

    expect(merged.map((chain) => chain.id)).toEqual([8453, 42161, 232]);
  });
});
