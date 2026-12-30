import { describe, expect, it } from "vitest";
import {
  formatBalanceLabel,
  formatRawAmount,
  formatRouteAmount,
  formatUsdLabel,
  parseDecimalAmount
} from "@/helpers/lifi/amount";

describe("parseDecimalAmount", () => {
  it("scales a decimal into base units", () => {
    expect(parseDecimalAmount("1.5", 6)).toBe(1_500_000n);
  });

  it("rejects an empty amount and extra precision", () => {
    expect(parseDecimalAmount("0", 6)).toBeNull();
    expect(parseDecimalAmount("1.123", 2)).toBeNull();
  });
});

describe("formatRawAmount", () => {
  it("trims trailing zeros", () => {
    expect(formatRawAmount(1_500_000n, 6)).toBe("1.5");
  });
});

describe("formatBalanceLabel", () => {
  it("groups thousands and keeps a short fraction", () => {
    expect(formatBalanceLabel(1_802_638_622n, 6)).toBe("1,802.6386");
  });

  it("uses a subscript for long leading zeros", () => {
    expect(formatBalanceLabel(348n, 7)).toBe("0.0₄348");
  });

  it("compacts millions", () => {
    expect(formatBalanceLabel(1_200_000n, 0)).toBe("1.20M");
  });
});

describe("formatRouteAmount", () => {
  it("keeps six digits after the decimal", () => {
    expect(formatRouteAmount(137_300_000_000_000_000n, 18)).toBe("0.137300");
    expect(formatRouteAmount(137_000_000_000_000_000n, 18)).toBe("0.137000");
  });
});

describe("formatUsdLabel", () => {
  it("thresholds dust under one cent", () => {
    expect(formatUsdLabel(0.004)).toBe("<$0.01");
  });
});
