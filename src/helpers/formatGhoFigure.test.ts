import { describe, expect, it } from "vitest";
import { formatGhoFigure } from "@/helpers/formatGhoFigure";

const gho = (text: string): bigint => {
  const [whole, fraction = ""] = text.split(".");

  return BigInt(whole + fraction.padEnd(18, "0"));
};

describe("formatGhoFigure", () => {
  it("shows cents from one on, cut and not rounded up", () => {
    expect(formatGhoFigure(gho("128.4207"), "en")).toBe("128.42");
    expect(formatGhoFigure(gho("1.999999"), "en")).toBe("1.99");
    expect(formatGhoFigure(gho("1.15"), "en")).toBe("1.15");
    expect(formatGhoFigure(gho("40"), "en")).toBe("40.00");
  });

  it("keeps the small change below one", () => {
    expect(formatGhoFigure(gho("0.045"), "en")).toBe("0.045");
    expect(formatGhoFigure(gho("0.3"), "en")).toBe("0.30");
    expect(formatGhoFigure(gho("0.00009"), "en")).toBe("<0.0001");
  });

  it("writes it the reader's way", () => {
    expect(formatGhoFigure(gho("12345.678"), "tr")).toBe("12.345,67");
    expect(formatGhoFigure(gho("0.00001"), "tr")).toBe("<0,0001");
  });

  it("has a plain zero", () => {
    expect(formatGhoFigure(0n, "tr")).toBe("0");
  });
});
