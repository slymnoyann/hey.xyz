import { describe, expect, it } from "vitest";
import { formatSignedPercent } from "@/components/Stock/StockChange";

describe("formatSignedPercent", () => {
  it("prints the minus the amounts beside it use", () => {
    expect(formatSignedPercent(-12.349, "en")).toBe("\u221212.35%");
    expect(formatSignedPercent(16.38, "tr")).toBe("+%16,38");
  });

  it("gives what rounds to nothing no direction", () => {
    expect(formatSignedPercent(-0.001, "en")).toBe("0.00%");
    expect(formatSignedPercent(0.04, "en", { isShort: true })).toBe("0.0%");
  });

  it("drops the decimals of a short figure from a hundred on", () => {
    expect(formatSignedPercent(420.53, "en", { isShort: true })).toBe("+421%");
    expect(formatSignedPercent(-18.93, "en", { isShort: true })).toBe(
      "\u221218.9%"
    );
  });
});
