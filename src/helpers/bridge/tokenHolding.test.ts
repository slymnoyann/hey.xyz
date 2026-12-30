import { describe, expect, it } from "vitest";
import { toTokenHolding } from "@/helpers/bridge/tokenHolding";
import type { LifiToken } from "@/helpers/lifi/types";

const TOKEN: LifiToken = {
  address: "0x0000000000000000000000000000000000000000",
  chainId: 8453,
  coinKey: "ETH",
  decimals: 18,
  logoURI: null,
  name: "ETH",
  priceUSD: "2000",
  symbol: "ETH"
};

describe("toTokenHolding", () => {
  it("states the amount and its dollar value", () => {
    const holding = toTokenHolding(TOKEN, 1_500_000_000_000_000_000n);

    expect(holding.amount).toBe(1_500_000_000_000_000_000n);
    expect(holding.valueUsd).toBe(3000);
    expect(holding.isOwned).toBe(true);
  });

  it("treats a missing balance as not owned", () => {
    const holding = toTokenHolding(TOKEN, undefined);

    expect(holding.amount).toBe(0n);
    expect(holding.valueUsd).toBe(0);
    expect(holding.isOwned).toBe(false);
  });

  it("leaves the value empty when the token has no price", () => {
    const holding = toTokenHolding({ ...TOKEN, priceUSD: null }, 10n ** 18n);

    expect(holding.valueUsd).toBeNull();
    expect(holding.isOwned).toBe(true);
  });

  it("believes no price of what LI.FI warns of", () => {
    const holding = toTokenHolding({ ...TOKEN, trust: "flagged" }, 10n ** 18n);

    expect(holding.valueUsd).toBeNull();
    expect(holding.isOwned).toBe(true);
  });
});
