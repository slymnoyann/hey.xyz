import { describe, expect, it } from "vitest";
import { pickBestStockQuote } from "@/helpers/tokenizedStockTrade/stockTradeQuotes";

describe("pickBestStockQuote", () => {
  it("takes the answer that hands back the most output", () => {
    const picked = pickBestStockQuote([
      { amountOut: 2_843_488n, source: "relay" as const },
      { amountOut: 2_850_000n, source: "lifi" as const }
    ]);

    expect(picked?.best.source).toBe("lifi");
    expect(picked?.alternatives).toEqual([
      { amountOut: 2_843_488n, source: "relay" }
    ]);
  });

  it("keeps Relay on a tie and drops missing or empty answers", () => {
    expect(
      pickBestStockQuote([
        { amountOut: 10n, source: "lifi" as const },
        { amountOut: 10n, source: "relay" as const }
      ])?.best.source
    ).toBe("relay");
    expect(
      pickBestStockQuote([null, { amountOut: 5n, source: "lifi" as const }])
        ?.best.source
    ).toBe("lifi");
    expect(
      pickBestStockQuote([null, { amountOut: 0n, source: "relay" as const }])
    ).toBeNull();
  });

  it("ranks all six Base providers (Relay, LI.FI, KyberSwap, ParaSwap, Uniswap, 0x) by highest output", () => {
    const picked = pickBestStockQuote([
      { amountOut: 830_000n, source: "relay" as const },
      { amountOut: 835_000n, source: "lifi" as const },
      { amountOut: 842_000n, source: "kyberswap" as const },
      { amountOut: 839_000n, source: "paraswap" as const },
      { amountOut: 845_000n, source: "uniswap" as const },
      { amountOut: 848_000n, source: "zerox" as const }
    ]);

    expect(picked?.best).toEqual({ amountOut: 848_000n, source: "zerox" });
    expect(picked?.alternatives).toEqual([
      { amountOut: 845_000n, source: "uniswap" },
      { amountOut: 842_000n, source: "kyberswap" },
      { amountOut: 839_000n, source: "paraswap" },
      { amountOut: 835_000n, source: "lifi" },
      { amountOut: 830_000n, source: "relay" }
    ]);
  });
});
