import { describe, expect, it } from "vitest";
import {
  combineRouteAnswers,
  FAIR_QUOTE_MAX_RATIO,
  FAIR_QUOTE_MIN_RATIO,
  judgeStockQuote,
  parseDexScreenerPairs,
  pickDue,
  quoteValueRatio,
  RELAY_PROBE_AMOUNT,
  ROUTE_OK_TTL_SECONDS,
  ROUTE_REFUSED_TTL_SECONDS,
  relayRouteFromStatus,
  routeAnswerFromStatus,
  routeTtlSeconds
} from "./stockMarketsScan";

const A = `0x${"a".repeat(40)}`;
const B = `0x${"b".repeat(40)}`;
const C = `0x${"c".repeat(40)}`;
const USDC = `0x${"1".repeat(40)}`;

describe("parseDexScreenerPairs", () => {
  it("sums pools, dedupes pairs and keeps the deepest pool's price", () => {
    const pairs = [
      {
        baseToken: { address: A },
        liquidity: { usd: 1000 },
        pairAddress: "0xp1",
        priceUsd: "187.5",
        quoteToken: { address: USDC },
        volume: { h24: 50 }
      },
      {
        baseToken: { address: A },
        liquidity: { usd: 1000 },
        pairAddress: "0xp1",
        priceUsd: "1",
        quoteToken: { address: USDC },
        volume: { h24: 50 }
      },
      {
        baseToken: { address: A },
        liquidity: { usd: 3.5 },
        pairAddress: "0xp2",
        priceUsd: "150",
        quoteToken: { address: USDC },
        volume: { h24: 1 }
      }
    ];
    const result = parseDexScreenerPairs(pairs, [A, B]);
    expect(result.get(A)).toEqual({
      liquidityUsd: 1003.5,
      priceUsd: 187.5,
      volume24hUsd: 51
    });
  });

  it("records an unindexed contract as no pool, with no floor on depth", () => {
    const pairs = [
      {
        baseToken: { address: C },
        liquidity: { usd: 1.2 },
        pairAddress: "0xp3",
        priceUsd: "9",
        quoteToken: { address: USDC },
        volume: { h24: 0 }
      }
    ];
    const result = parseDexScreenerPairs(pairs, [B, C]);
    expect(result.get(B)?.liquidityUsd).toBe(0);
    expect(result.get(C)?.liquidityUsd).toBe(1.2);
  });
});

describe("relayRouteFromStatus", () => {
  it("separates answers from failures", () => {
    expect(relayRouteFromStatus(200)).toBe(true);
    expect(relayRouteFromStatus(400)).toBe(false);
    expect(relayRouteFromStatus(429)).toBeNull();
    expect(relayRouteFromStatus(502)).toBeNull();
    expect(relayRouteFromStatus(0)).toBeNull();
  });

  it("probes with a $1 buy", () => {
    expect(RELAY_PROBE_AMOUNT).toBe("1000000");
  });
});

describe("pickDue", () => {
  const now = Date.parse("2026-12-12T12:00:00Z");
  const ago = (seconds: number) => new Date(now - seconds * 1000).toISOString();

  it("asks new contracts first, then answers older than a day", () => {
    const rows = [
      {
        contract_address: A,
        liquidity_checked_at: ago(3600),
        relay_routable: true,
        route_checked_at: ago(3600)
      },
      {
        contract_address: B,
        liquidity_checked_at: ago(2 * 86_400),
        relay_routable: false,
        route_checked_at: ago(2 * 86_400)
      },
      {
        contract_address: C,
        liquidity_checked_at: null,
        relay_routable: null,
        route_checked_at: null
      }
    ];
    expect(pickDue(rows, "liquidity", now, 5)).toEqual([C, B]);
    expect(pickDue(rows, "route", now, 5)).toEqual([C, B]);
    expect(pickDue(rows, "route", now, 1)).toEqual([C]);
  });

  it("only ever shortens a route window", () => {
    const ttl = routeTtlSeconds(A, true);
    expect(ttl).toBeLessThanOrEqual(ROUTE_OK_TTL_SECONDS);
    expect(ttl).toBeGreaterThanOrEqual(ROUTE_OK_TTL_SECONDS * 0.85);
    expect(routeTtlSeconds(A, false)).toBeLessThanOrEqual(
      ROUTE_REFUSED_TTL_SECONDS
    );
  });
});

describe("judgeStockQuote", () => {
  // RKTc: 8 decimals at $15.30 a share. $1 buys about 0.0654 shares.
  const decimals = 8;
  const price = 15.3;

  it("counts a quote worth about the dollar spent", () => {
    // LI.FI's live answer for RKTc: 6342756 units = 0.0634 shares = $0.97.
    expect(judgeStockQuote(6_342_756n, decimals, price)).toBe("route");
    expect(quoteValueRatio(6_342_756n, decimals, price)).toBeCloseTo(0.97, 2);
  });

  it("refuses a dust-pool quote far below or above the share price", () => {
    // Half a cent of stock for a dollar, read as if the token had 18 decimals.
    expect(judgeStockQuote(30_000n, decimals, price)).toBe("refused");
    // Ten dollars of stock for one: a broken pool, not a real fill.
    expect(judgeStockQuote(65_359_477n, decimals, price)).toBe("refused");
  });

  it("keeps the fair band at half to one and a half times the spend", () => {
    const sharesFor = (ratio: number) =>
      BigInt(Math.round((ratio / price) * 10 ** decimals));
    expect(
      judgeStockQuote(sharesFor(FAIR_QUOTE_MIN_RATIO + 0.01), decimals, price)
    ).toBe("route");
    expect(
      judgeStockQuote(sharesFor(FAIR_QUOTE_MIN_RATIO - 0.01), decimals, price)
    ).toBe("refused");
    expect(
      judgeStockQuote(sharesFor(FAIR_QUOTE_MAX_RATIO - 0.01), decimals, price)
    ).toBe("route");
    expect(
      judgeStockQuote(sharesFor(FAIR_QUOTE_MAX_RATIO + 0.01), decimals, price)
    ).toBe("refused");
  });

  it("refuses no amount and accepts any amount without a reference", () => {
    expect(judgeStockQuote(null, decimals, price)).toBe("refused");
    expect(judgeStockQuote(0n, decimals, price)).toBe("refused");
    expect(judgeStockQuote(5n, null, price)).toBe("route");
    expect(judgeStockQuote(5n, decimals, null)).toBe("route");
  });
});

describe("routeAnswerFromStatus", () => {
  it("reads a 4xx as a refusal and anything else as no answer", () => {
    expect(routeAnswerFromStatus(400)).toBe("refused");
    expect(routeAnswerFromStatus(404)).toBe("refused");
    expect(routeAnswerFromStatus(429)).toBe("unknown");
    expect(routeAnswerFromStatus(500)).toBe("unknown");
    expect(routeAnswerFromStatus(0)).toBe("unknown");
  });

  // Else a key that ran out would take every stock off the list.
  it("does not blame the route for a key that is not accepted", () => {
    expect(routeAnswerFromStatus(401)).toBe("unknown");
    expect(routeAnswerFromStatus(403)).toBe("unknown");
  });
});

describe("combineRouteAnswers", () => {
  it("is routable when any provider has a fair route, naming it", () => {
    expect(
      combineRouteAnswers([
        { answer: "refused", provider: "relay" },
        { answer: "refused", provider: "zerox" },
        { answer: "route", provider: "lifi" },
        { answer: "route", provider: "kyberswap" }
      ])
    ).toEqual({ provider: "kyberswap", routable: true });
  });

  it("is not routable only when most providers said no", () => {
    expect(
      combineRouteAnswers([
        { answer: "refused", provider: "relay" },
        { answer: "refused", provider: "kyberswap" },
        { answer: "unknown", provider: "paraswap" },
        { answer: "refused", provider: "lifi" }
      ])
    ).toEqual({ provider: null, routable: false });
  });

  it("stores nothing when the providers mostly did not answer", () => {
    expect(
      combineRouteAnswers([
        { answer: "refused", provider: "relay" },
        { answer: "unknown", provider: "kyberswap" },
        { answer: "unknown", provider: "paraswap" },
        { answer: "unknown", provider: "lifi" }
      ])
    ).toEqual({ provider: null, routable: null });
    expect(combineRouteAnswers([])).toEqual({
      provider: null,
      routable: null
    });
  });
});
