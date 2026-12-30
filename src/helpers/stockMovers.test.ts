import { describe, expect, it } from "vitest";
import { pickStockMovers } from "@/helpers/stockMovers";

const token = (ticker: string, change24h: number | null, tradable = true) => ({
  change24h,
  symbol: `${ticker}c`,
  ticker,
  tradable
});

const TOKENS = [
  token("CAN", 22.07, false),
  token("NVDA", 0.72),
  token("MSTR", 7.31),
  token("CRCL", -6.4),
  token("KO", 0),
  token("NEW", null)
];

describe("pickStockMovers", () => {
  it("ranks falls beside rises and leaves out what cannot be bought", () => {
    expect(pickStockMovers(TOKENS, 5).map(({ ticker }) => ticker)).toEqual([
      "MSTR",
      "CRCL",
      "NVDA"
    ]);
  });

  it("does not recommend the stock whose page it is", () => {
    for (const current of ["$MSTRc", "MSTR", "mstrc"]) {
      expect(pickStockMovers(TOKENS, 1, current)[0]?.ticker).toBe("CRCL");
    }
  });
});
