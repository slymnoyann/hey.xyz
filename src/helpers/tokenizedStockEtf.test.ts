import { describe, expect, it } from "vitest";
import {
  FEATURED_BASE_ISHARES_ETFS,
  getStockEtfMeta,
  isStockEtf
} from "@/helpers/tokenizedStockEtf";

describe("tokenizedStockEtf", () => {
  it("recognizes all 11 featured liquid Base iShares ETFs with exact categories", () => {
    expect(FEATURED_BASE_ISHARES_ETFS).toHaveLength(11);

    const expected: Record<string, string> = {
      ARTYc: "equities",
      IAUc: "commodities",
      IBITc: "crypto",
      IEFAc: "equities",
      IEMGc: "equities",
      IQQc: "equities",
      IVVc: "equities",
      SGOVc: "treasuries",
      SLVc: "commodities",
      SOXXc: "equities",
      TLTc: "treasuries"
    };

    for (const [symbol, category] of Object.entries(expected)) {
      const meta = getStockEtfMeta({
        name: "iShares Test",
        symbol,
        ticker: symbol.slice(0, -1)
      });
      expect(meta?.category).toBe(category);
      expect(meta?.isFeaturedIshares).toBe(true);
      expect(meta?.shortLabel.length).toBeGreaterThan(0);
    }
  });

  it("recognizes other catalog ETFs by ticker or name and excludes individual stocks", () => {
    expect(
      getStockEtfMeta({
        name: "SPDR S&P 500 ETF Trust",
        symbol: "SPYc",
        ticker: "SPY"
      })?.category
    ).toBe("equities");

    expect(
      getStockEtfMeta({
        name: "Custom Gold Commodity ETF",
        symbol: "XGLDc",
        ticker: "XGLD"
      })?.category
    ).toBe("commodities");

    expect(
      isStockEtf({
        name: "NVIDIA Corporation",
        symbol: "NVDAc",
        ticker: "NVDA"
      })
    ).toBe(false);

    expect(
      isStockEtf({
        name: "Apple Inc.",
        symbol: "AAPLc",
        ticker: "AAPL"
      })
    ).toBe(false);
  });
});
