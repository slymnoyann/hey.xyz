import { getAddress, isAddress } from "viem";
import { describe, expect, it } from "vitest";
import {
  type LiquiditySortableStockHoldingRow,
  normalizeStockMultiplier,
  reverseKnownRows,
  type SortableStockHoldingRow,
  sortStockHoldingRows,
  sortStockHoldingRowsByLiquidity,
  stockHoldingAmountToNumber,
  stockHoldingShareCount,
  stockHoldingSortRank,
  stockHoldingValueUsd,
  summarizePortfolioHoldings,
  sumRoundedUsdValues
} from "@/helpers/tokenizedStockTrade/holdings";
import { normalizeStockTokenAddress } from "@/helpers/tokenizedStockTrade/holdingsRead";

/** Base's Allbirds token, which the listing API ships mis-checksummed. */
const BIRDc = "0xb200000000000000000000535fE96f18204BFD96";
const AAPLc = "0xb200000000000000000000C2e324d24d7eEcd1fb";

describe("normalizeStockTokenAddress", () => {
  /**
   * viem refuses a mixed-case address whose EIP-55 casing does not match its
   * checksum, and one such contract fails every call in a multicall batch. The
   * catalog's casing must therefore never reach the RPC.
   */
  it("repairs a mis-checksummed catalog address", () => {
    expect(isAddress(BIRDc)).toBe(false);

    expect(normalizeStockTokenAddress(BIRDc)).toBe(
      "0xB200000000000000000000535fE96f18204BFD96"
    );
  });

  it("keeps an already checksummed address intact", () => {
    expect(normalizeStockTokenAddress(AAPLc)).toBe(getAddress(AAPLc));
  });

  it("accepts an all-lowercase address", () => {
    expect(normalizeStockTokenAddress(AAPLc.toLowerCase())).toBe(
      getAddress(AAPLc)
    );
  });

  it("drops an address that is not 20 bytes", () => {
    expect(normalizeStockTokenAddress("0x1234")).toBeNull();
    expect(normalizeStockTokenAddress("")).toBeNull();
  });
});

describe("sortStockHoldingRows", () => {
  const row = (
    name: string,
    balance: bigint,
    price: number | null
  ): SortableStockHoldingRow => ({
    balance,
    decimals: 8,
    price,
    token: { name }
  });

  it("keeps held positions first, ordered by mark value", () => {
    const sorted = sortStockHoldingRows(
      [
        row("Small", 1_000_000n, 10),
        row("Empty", 0n, 50),
        row("Big", 1_000_000n, 100)
      ],
      true
    );

    expect(sorted.map((entry) => entry.token.name)).toEqual([
      "Big",
      "Small",
      "Empty"
    ]);
  });

  /**
   * The whole point of the middle group: a token with no balance but a live
   * quote is something the row can buy, so it has to sit above the unpriced
   * tail of the catalog instead of behind 100 alphabetical neighbours.
   */
  it("puts tradable tokens without a balance above unpriced ones", () => {
    const sorted = sortStockHoldingRows(
      [row("Aardvark (no price)", 0n, null), row("Zebra (priced)", 0n, 25)],
      true
    );

    expect(sorted.map((entry) => entry.token.name)).toEqual([
      "Zebra (priced)",
      "Aardvark (no price)"
    ]);
  });

  it("orders each group alphabetically", () => {
    const sorted = sortStockHoldingRows(
      [
        row("Zulu (priced)", 0n, 5),
        row("Alpha (priced)", 0n, 5),
        row("Zulu (unpriced)", 0n, null),
        row("Alpha (unpriced)", 0n, null)
      ],
      true
    );

    expect(sorted.map((entry) => entry.token.name)).toEqual([
      "Alpha (priced)",
      "Zulu (priced)",
      "Alpha (unpriced)",
      "Zulu (unpriced)"
    ]);
  });

  it("collapses to held-then-alphabetical when quoting is off", () => {
    const sorted = sortStockHoldingRows(
      [row("Zulu", 0n, 5), row("Alpha", 0n, 5), row("Held", 1_000n, 5)],
      false
    );

    expect(sorted.map((entry) => entry.token.name)).toEqual([
      "Held",
      "Alpha",
      "Zulu"
    ]);
  });

  it("ranks a held row above any tradable row", () => {
    const held = row("Held", 1n, null);
    const tradable = row("Tradable", 0n, 99);

    expect(stockHoldingSortRank(held, true)).toBe(0);
    expect(stockHoldingSortRank(tradable, true)).toBe(1);
    expect(stockHoldingSortRank(row("Dead", 0n, null), true)).toBe(2);
  });
});

describe("sumRoundedUsdValues", () => {
  /**
   * The rows print cents, so the total must be their sum. Rounding the raw
   * floats once instead left the card two cents above the column it printed.
   */
  it("adds the cents each row shows", () => {
    expect(sumRoundedUsdValues([0.014, 0.014])).toBe(0.02);
    expect(sumRoundedUsdValues([1.005, 1.005])).toBe(2.02);
  });

  it("skips rows without a price", () => {
    expect(sumRoundedUsdValues([1.5, null, 2.25])).toBe(3.75);
  });

  it("returns zero for an empty or unpriced list", () => {
    expect(sumRoundedUsdValues([])).toBe(0);
    expect(sumRoundedUsdValues([null, null])).toBe(0);
  });

  it("stays at cent precision across a long list", () => {
    const values = Array.from({ length: 57 }, (_, index) => index * 0.137);
    const total = sumRoundedUsdValues(values);

    expect(Math.round(total * 100)).toBe(total * 100);
    expect(total).toBeGreaterThan(0);
  });
});

describe("summarizePortfolioHoldings", () => {
  const row = (price: number | null, balance: bigint) => ({
    balance,
    decimals: 8,
    price,
    token: { name: "X" }
  });

  it("drops an untouched row from both the list and the total", () => {
    const summary = summarizePortfolioHoldings([
      row(10, 100_000_000n),
      row(10, 0n)
    ]);

    expect(summary.rows).toHaveLength(1);
    expect(summary.totalValueUsd).toBe(10);
    expect(summary.unpricedCount).toBe(0);
  });

  it("keeps an unpriced holding but says the total excludes it", () => {
    const summary = summarizePortfolioHoldings([
      row(10, 100_000_000n),
      row(null, 500_000_000n)
    ]);

    expect(summary.rows).toHaveLength(2);
    expect(summary.unpricedCount).toBe(1);
    expect(summary.totalValueUsd).toBe(10);
  });

  it("orders by mark value and totals the printed cents", () => {
    const summary = summarizePortfolioHoldings([
      row(1, 100_000_000n),
      row(1, 300_000_000n),
      row(0.014, 100_000_000n)
    ]);

    expect(summary.rows.map((entry) => entry.valueUsd)).toEqual([3, 1, 0.014]);
    expect(summary.totalValueUsd).toBe(4.01);
  });
});

describe("stockHoldingValueUsd", () => {
  /** Stock tokens use 8 decimals, not the usual 18. */
  it("scales by the token decimals before applying the price", () => {
    const holding = { balance: 1_469_345_999n, decimals: 8 };

    expect(stockHoldingAmountToNumber(holding)).toBeCloseTo(14.69345999);
    expect(stockHoldingValueUsd(holding, 341.51)).toBeCloseTo(5017.9635, 3);
  });

  it("values an untouched token at zero", () => {
    expect(stockHoldingValueUsd({ balance: 0n, decimals: 8 }, 341.51)).toBe(0);
  });

  it("reports no value when Coinbase publishes no price", () => {
    expect(
      stockHoldingValueUsd({ balance: 1_000n, decimals: 8 }, null)
    ).toBeNull();
  });
});

describe("stockHoldingShareCount", () => {
  /**
   * SNDKc carries a multiplier of 8: one token is eight underlying shares, and
   * the token's own price already includes that, so only the share label moves.
   */
  it("scales token units to share equivalents by the multiplier", () => {
    const holding = { balance: 100_000_000n, decimals: 8 };

    expect(stockHoldingShareCount(holding, 8)).toBe(8);
    expect(stockHoldingAmountToNumber(holding)).toBe(1);
    expect(stockHoldingValueUsd(holding, 729.51)).toBeCloseTo(729.51);
  });

  it("counts one share per token when the catalog omits the multiplier", () => {
    const holding = { balance: 250_000_000n, decimals: 8 };

    expect(stockHoldingShareCount(holding, undefined)).toBe(2.5);
    expect(stockHoldingShareCount(holding, null)).toBe(2.5);
  });

  it("follows a reinvested dividend and a reverse split", () => {
    const holding = { balance: 1_000_000_000n, decimals: 8 };

    expect(stockHoldingShareCount(holding, 1.02)).toBeCloseTo(10.2);
    expect(stockHoldingShareCount(holding, 0.5)).toBe(5);
  });

  it("ignores a multiplier that cannot be a factor", () => {
    expect(normalizeStockMultiplier(0)).toBe(1);
    expect(normalizeStockMultiplier(-2)).toBe(1);
    expect(normalizeStockMultiplier(Number.NaN)).toBe(1);
  });
});

describe("stockHoldingSortRank with paused transfers", () => {
  it("does not offer a paused token in the buyable group", () => {
    const paused: SortableStockHoldingRow = {
      balance: 0n,
      decimals: 8,
      price: 100,
      token: { name: "Paused" },
      transferPaused: true
    };

    expect(stockHoldingSortRank(paused, true)).toBe(2);
    expect(
      stockHoldingSortRank({ ...paused, transferPaused: false }, true)
    ).toBe(1);
  });
});

describe("sortStockHoldingRowsByLiquidity", () => {
  const liquidityRow = (
    name: string,
    liquidityUsd: number | null,
    balance: bigint,
    price: number | null,
    multiplier = 1
  ): LiquiditySortableStockHoldingRow => ({
    balance,
    decimals: 8,
    liquidityUsd,
    multiplier,
    price,
    token: { name }
  });

  it("orders by liquidity, then USD balance, then share count, then name", () => {
    const sorted = sortStockHoldingRowsByLiquidity(
      [
        liquidityRow("Zulu (unheld)", null, 0n, 50),
        liquidityRow("Alpha (unheld)", 0, 0n, 50),
        liquidityRow("Unpriced 2 shares", null, 200_000_000n, null),
        liquidityRow("Unpriced 5 shares", null, 500_000_000n, null),
        liquidityRow("Held $100 / 2 shares", null, 200_000_000n, 50),
        liquidityRow("Held $100 / 5 shares", null, 500_000_000n, 20),
        liquidityRow("Held $300", null, 300_000_000n, 100),
        liquidityRow("Liquid $50k", 50_000, 0n, 10),
        liquidityRow("Liquid $250k", 250_000, 0n, 10)
      ],
      "tr"
    );

    expect(sorted.map((entry) => entry.token.name)).toEqual([
      "Liquid $250k",
      "Liquid $50k",
      "Held $300",
      "Held $100 / 5 shares",
      "Held $100 / 2 shares",
      "Unpriced 5 shares",
      "Unpriced 2 shares",
      "Alpha (unheld)",
      "Zulu (unheld)"
    ]);
  });
});

describe("reverseKnownRows", () => {
  it("flips the order but keeps rows without the figure last", () => {
    expect(
      reverseKnownRows([3, 2, 1, null, undefined], (row) => row != null)
    ).toEqual([1, 2, 3, null, undefined]);
  });
});
