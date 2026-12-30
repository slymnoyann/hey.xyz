import { describe, expect, it } from "vitest";
import {
  bridgeCost,
  bridgeCostTone,
  estimateReceiveUnits
} from "@/helpers/bridge/cost";
import type { BridgeQuote } from "@/helpers/bridge/quotes";
import type { LifiToken } from "@/helpers/lifi/types";

const token = (symbol: string, priceUSD: string | null): LifiToken => ({
  address: `0x${symbol}`,
  chainId: 1,
  coinKey: symbol,
  decimals: 18,
  logoURI: null,
  name: symbol,
  priceUSD,
  symbol
});
const eth = token("ETH", "1500");
const gho = token("GHO", "1");
const raw = (units: number) => BigInt(Math.round(units * 1e6)) * 10n ** 12n;
const quote = (
  payUnits: number,
  receiveUnits: number,
  rest: Partial<BridgeQuote> = {}
) =>
  ({
    feeUsd: null,
    gasTopUp: null,
    gasUsd: null,
    paidUsd: null,
    payRaw: raw(payUnits),
    receiveDecimals: 18,
    receiveRaw: raw(receiveUnits),
    receiveUsd: null,
    ...rest
  }) as BridgeQuote;

describe("bridgeCost", () => {
  it("counts the coins when the same one comes out", () => {
    const cost = bridgeCost({
      from: eth,
      // Two feeds that disagree on ETH must not turn into a cost.
      quote: quote(1, 0.999, { paidUsd: 1500, receiveUsd: 1490 }),
      to: eth
    });

    expect(cost?.usd).toBeCloseTo(1.5, 6);
    expect(cost?.percent).toBeCloseTo(0.1, 6);
  });

  it("takes a trade's two sides from the same answer", () => {
    const cost = bridgeCost({
      from: eth,
      quote: quote(0.1, 148, { paidUsd: 152, receiveUsd: 148 }),
      to: gho
    });

    expect(cost?.usd).toBeCloseTo(4, 6);
    // What stands under the two amounts, so the cost is their difference.
    expect([cost?.paidUsd, cost?.receivedUsd]).toEqual([152, 148]);
    expect(bridgeCostTone(cost)).toBe("warning");
  });

  it("goes by the lists when the provider names no dollars", () => {
    expect(
      bridgeCost({ from: eth, quote: quote(0.1, 149), to: gho })?.usd
    ).toBeCloseTo(1, 6);
  });

  it("never claims a profit, and knows when it does not know", () => {
    expect(
      bridgeCost({ from: eth, quote: quote(0.1, 151), to: gho })
    ).toMatchObject({ percent: 0, usd: 0 });
    expect(
      bridgeCost({ from: token("X", null), quote: quote(1, 1), to: gho })
    ).toBeNull();
  });

  it("says what it is made of", () => {
    const cost = bridgeCost({
      from: eth,
      quote: quote(0.1, 148.5, { feeUsd: 0.4, gasUsd: 0.25 }),
      to: gho
    });

    expect(cost?.parts.carrierUsd).toBeCloseTo(0.4, 6);
    expect(cost?.parts.priceUsd).toBeCloseTo(1.1, 6);
    expect(cost?.parts.networkUsd).toBeCloseTo(0.25, 6);
    expect(cost?.usd).toBeCloseTo(1.75, 6);
  });

  it("does not call coins a cost that arrive for the network fee", () => {
    expect(
      bridgeCost({
        from: gho,
        quote: quote(100, 97.96, { gasTopUp: { raw: null, usd: 2 } }),
        to: gho
      })?.usd
    ).toBeCloseTo(0.04, 6);
  });

  it("goes by the others where a carrier does not name the network's fee", () => {
    const silent = quote(1, 0.999);
    const cost = bridgeCost({
      from: eth,
      offers: [silent, quote(1, 0.998, { gasUsd: 0.02 })],
      quote: silent,
      to: eth
    });

    // The same coin on both sides: all that is missing is the carrier's fee.
    expect(cost?.parts.carrierUsd).toBeCloseTo(1.5, 6);
    expect(cost?.parts).toMatchObject({
      mixedUsd: null,
      networkUsd: 0.02,
      priceUsd: null
    });
  });

  it("does not make up a split nobody has named", () => {
    expect(
      bridgeCost({ from: eth, quote: quote(0.1, 149), to: gho })?.parts
    ).toMatchObject({ carrierUsd: null, networkUsd: null, priceUsd: null });
  });
});

describe("bridgeCostTone", () => {
  it("warns by share, and alarms only when it is money too", () => {
    expect(bridgeCostTone(null)).toBe("plain");
    expect(bridgeCostTone({ percent: 0.4, usd: 40 })).toBe("plain");
    expect(bridgeCostTone({ percent: 6, usd: 0.3 })).toBe("warning");
    expect(bridgeCostTone({ percent: 3, usd: 1.5 })).toBe("danger");
  });
});

describe("estimateReceiveUnits", () => {
  it("prefers the last answer's rate to the listed prices", () => {
    const pair = { from: eth, payUnits: 2, to: gho };

    expect(estimateReceiveUnits({ ...pair, lastRate: 1490 })).toBe(2980);
    expect(estimateReceiveUnits({ ...pair, lastRate: null })).toBe(3000);
    expect(
      estimateReceiveUnits({ ...pair, from: token("X", null), lastRate: null })
    ).toBeNull();
  });
});
