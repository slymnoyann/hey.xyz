import { describe, expect, it } from "vitest";
import {
  formatAboutUsd,
  formatAssetAmount,
  formatAssetUnits,
  formatBridgeClock,
  formatBridgeTime,
  formatListAmount
} from "@/helpers/bridge/format";

describe("formatAssetUnits", () => {
  it("shows the figures that matter at any size", () => {
    expect(formatAssetUnits(77.7362, "tr")).toBe("77,7362");
    expect(formatAssetUnits(1554.720523, "tr")).toBe("1.554,72");
    expect(formatAssetUnits(1_234_567.891, "en")).toBe("1,234,567.89");
    expect(formatAssetUnits(0.03215871234, "en")).toBe("0.0321587");
    expect(formatAssetUnits(0.05, "tr")).toBe("0,05");
  });

  it("cuts instead of rounding up", () => {
    expect(formatAssetUnits(77.73629, "en")).toBe("77.7362");
    expect(formatAssetUnits(0.29, "en")).toBe("0.29");
  });

  it("says zero for nothing", () => {
    expect(formatAssetUnits(0, "en")).toBe("0");
    expect(formatAssetUnits(Number.NaN, "en")).toBe("0");
  });
});

describe("formatAssetAmount", () => {
  it("folds the zeros of dust", () => {
    expect(formatAssetAmount(123n, 12, "tr")).toBe("0,0₉123");
    expect(formatAssetAmount(50_000_000_000_000_000n, 18, "tr")).toBe("0,05");
  });
});

describe("formatListAmount", () => {
  it("stops at the cents, and never says more than there is", () => {
    expect(formatListAmount(100_022_004n, 6, "tr")).toBe("100,02");
    expect(formatListAmount(100_000_000n, 6, "tr")).toBe("100");
    expect(formatListAmount(1_554_729_900n, 6, "tr")).toBe("1.554,72");
    expect(formatListAmount(2_514_000_000_000_000n, 18, "tr")).toBe("0,002514");
  });
});

describe("formatAboutUsd", () => {
  it("guesses, except where it only knows a limit", () => {
    expect(formatAboutUsd(77.82, "tr")).toBe("≈ $77,82");
    expect(formatAboutUsd(0.004, "tr")).toBe("<$0,01");
    expect(formatAboutUsd(0, "en")).toBe("≈ $0.00");
    expect(formatAboutUsd(null, "en")).toBe("≈ $0.00");
  });
});

describe("formatBridgeTime", () => {
  it("counts in seconds, then minutes", () => {
    expect(formatBridgeTime(10, "tr")).toBe("10 sn.");
    expect(formatBridgeTime(0.4, "en", "long")).toBe("1 second");
    expect(formatBridgeTime(8, "en", "long")).toBe("8 seconds");
    expect(formatBridgeTime(120, "en")).toBe("2 min");
  });
});

describe("formatBridgeClock", () => {
  it("runs like a stopwatch", () => {
    expect(formatBridgeClock(7.9)).toBe("0:07");
    expect(formatBridgeClock(75)).toBe("1:15");
  });
});
