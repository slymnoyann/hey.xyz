import { describe, expect, it } from "vitest";
import { formatStockPercent } from "@/helpers/intl/formatStockPercent";

describe("formatStockPercent", () => {
  it("puts the sign where the reader's language does", () => {
    const signed = { isSigned: true };

    expect(formatStockPercent(0.72, "en", signed)).toBe("+0.72%");
    expect(formatStockPercent(0.72, "tr", signed)).toBe("+%0,72");
    expect(formatStockPercent(0.72, "de", signed)).toMatch(/^\+0,72\s%$/);
  });

  it("prints one minus everywhere, and none on what rounds to nothing", () => {
    expect(formatStockPercent(-12.349, "tr", { isSigned: true })).toBe(
      "\u2212%12,35"
    );
    expect(formatStockPercent(-0.04, "en")).toBe("\u22120.04%");
    expect(formatStockPercent(-0.001, "en", { isSigned: true })).toBe("0.00%");
  });

  it("drops the zeros nobody needs when told to", () => {
    const whole = { digits: 1, minDigits: 0 };

    expect(formatStockPercent(51, "tr", whole)).toBe("%51");
    expect(formatStockPercent(3.84, "en", whole)).toBe("3.8%");
  });
});
