import { describe, expect, it } from "vitest";
import {
  formatStockCompactUsd,
  formatStockUnitPrice
} from "@/helpers/intl/formatStockCurrency";

describe("formatStockUnitPrice", () => {
  it("reads as money in the reader's locale", () => {
    expect(formatStockUnitPrice(2631.579, "en")).toBe("$2,631.58");
    expect(formatStockUnitPrice(2631.579, "tr")).toBe("$2.631,58");
    // Locales that put the symbol last separate it with a non-breaking space.
    expect(formatStockUnitPrice(352.81, "de")).toBe("352,81\u00A0$");
  });

  /**
   * The price is divided out of the trade's legs, so it arrives with the float's
   * leftovers on the end rather than as a round figure.
   */
  it("rounds the division's leftovers away", () => {
    expect(formatStockUnitPrice(1183.456789, "en")).toBe("$1,183.46");
  });

  it("keeps the digits of a share that costs less than a cent", () => {
    expect(formatStockUnitPrice(0.00019, "en")).toBe("$0.00019");
    expect(formatStockUnitPrice(0.00019, "tr")).toBe("$0,00019");
  });

  /**
   * Full currency disambiguation would spell the dollar sign out differently in
   * each locale, which is noise inside a sentence.
   */
  it("keeps one dollar sign across locales", () => {
    for (const locale of [
      "de",
      "en",
      "es",
      "fr",
      "id",
      "ja",
      "ms",
      "ru",
      "ta",
      "tr",
      "uk",
      "vi",
      "zh"
    ] as const) {
      expect(formatStockUnitPrice(2631.58, locale)).toContain("$");
      expect(formatStockUnitPrice(2631.58, locale)).not.toContain("US$");
      expect(formatStockUnitPrice(2631.58, locale)).not.toContain("USD");
    }
  });
});

describe("formatStockCompactUsd", () => {
  it("spells out Turkish units so a thousand never reads as a billion", () => {
    const thousand = formatStockCompactUsd(472_400, "tr");
    const million = formatStockCompactUsd(4_300_000, "tr");

    expect(thousand).toContain("472,4");
    expect(thousand).toContain("bin");
    expect(thousand).not.toMatch(/\bB\b/u);
    expect(million).toContain("4,3");
    expect(million).toContain("milyon");
  });

  it("keeps the short units other locales already read correctly", () => {
    expect(formatStockCompactUsd(472_400, "en")).toBe("$472.4K");
  });
});
