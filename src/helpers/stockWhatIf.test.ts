import { describe, expect, it } from "vitest";
import { buildStockPriceLine } from "@/helpers/stockPriceLine";
import {
  formatWhatIfAge,
  formatWhatIfMoney,
  pickWhatIfTokens,
  whatIfMultiple
} from "@/helpers/stockWhatIf";

const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

describe("what-if wording", () => {
  const span = (from: string) => {
    const line = buildStockPriceLine([
      { t: day(from), v: 27.28 },
      { t: day("2026-12-24"), v: 142.01 }
    ]);

    if (!line) {
      throw new Error("no line");
    }

    return line;
  };

  it("grows the sum with the price", () => {
    expect(whatIfMultiple(span("2021-12-30")) * 100).toBeCloseTo(520.56, 2);
  });

  it("says how long ago in the reader's language", () => {
    expect(formatWhatIfAge(span("2021-12-30"), "en")).toBe("5 years ago");
    expect(formatWhatIfAge(span("2021-12-30"), "tr")).toBe("5 yıl önce");
    expect(formatWhatIfAge(span("1984-11-13"), "de")).toBe("vor 42 Jahren");
    expect(formatWhatIfAge(span("2025-12-24"), "ru")).toBe("1 год назад");
    expect(formatWhatIfAge(span("2026-06-25"), "en")).toBe("6 months ago");
  });

  it("drops the cents from five digits on", () => {
    expect(formatWhatIfMoney(520.56, "en")).toBe("$520.56");
    expect(formatWhatIfMoney(312_850.4, "en")).toBe("$312,850");
  });
});

it("offers known companies in a fixed order, only those listed", () => {
  const tokens = [{ ticker: "AAPL" }, { ticker: "ZZZZ" }, { ticker: "NVDA" }];

  expect(pickWhatIfTokens(tokens).map((token) => token.ticker)).toEqual([
    "NVDA",
    "AAPL"
  ]);
});
