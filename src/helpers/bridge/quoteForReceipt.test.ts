import { describe, expect, it, vi } from "vitest";
import { quoteForReceipt, tidyPay } from "@/helpers/bridge/quoteForReceipt";
import type { BridgeQuote } from "@/helpers/bridge/quotes";

const E6 = 1_000_000n;

/** A carrier that keeps a share and a fixed fee. */
const carrier = (keepBps: bigint, fixed: bigint) =>
  vi.fn(async (payRaw: bigint): Promise<BridgeQuote | null> => {
    const receiveRaw = (payRaw * (10_000n - keepBps)) / 10_000n - fixed;

    return receiveRaw > 0n ? ({ payRaw, receiveRaw } as BridgeQuote) : null;
  });

describe("quoteForReceipt", () => {
  it("corrects its guess until enough arrives", async () => {
    const ask = carrier(25n, E6 / 2n);
    const quote = await quoteForReceipt({
      ask,
      firstPay: 100n * E6,
      wanted: 100n * E6
    });

    expect(quote).not.toBeNull();
    expect(quote?.receiveRaw).toBeGreaterThanOrEqual(100n * E6);
    // And not by more than a hair.
    expect(Number(quote?.receiveRaw)).toBeLessThan(100.2 * 1e6);
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it("needs no second question where the first hits it", async () => {
    const ask = vi.fn(
      async () =>
        ({ payRaw: 100_031_970n, receiveRaw: 100n * E6 }) as BridgeQuote
    );

    expect(
      (await quoteForReceipt({ ask, firstPay: 1n, wanted: 100n * E6 }))?.payRaw
    ).toBe(100_031_970n);
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it("finds its way from a wild guess", async () => {
    const quote = await quoteForReceipt({
      ask: carrier(300n, 0n),
      firstPay: 1n * E6,
      wanted: 5000n * E6
    });

    expect(Number(quote?.receiveRaw) / 1e6).toBeCloseTo(5001.5, 0);
  });

  it("says so when nobody answers, and never comes back with too little", async () => {
    expect(
      await quoteForReceipt({
        ask: async () => null,
        firstPay: E6,
        wanted: E6
      })
    ).toBeNull();
    // Stuck at half of what is wanted, whatever is paid.
    expect(
      await quoteForReceipt({
        ask: async (payRaw) => ({ payRaw, receiveRaw: E6 }) as BridgeQuote,
        firstPay: E6,
        wanted: 2n * E6
      })
    ).toBeNull();
  });
});

describe("tidyPay", () => {
  it("keeps eight figures and rounds up", () => {
    expect(tidyPay(64_231_712_345_678_901n)).toBe(64_231_713_000_000_000n);
    expect(tidyPay(100_031_970n)).toBe(100_031_970n);
    expect(tidyPay(12n)).toBe(12n);
  });
});
