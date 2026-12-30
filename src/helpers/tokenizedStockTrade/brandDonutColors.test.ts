import { describe, expect, it } from "vitest";
import { paintBrandColors } from "@/helpers/tokenizedStockTrade/brandDonutColors";

const slice = (symbol: string, color = "#123456") => ({
  color,
  fraction: 0.1,
  iconUrl: null,
  name: symbol,
  symbol
});

const paint = (symbols: string[], isDark = true) =>
  paintBrandColors(
    symbols.map((symbol) => slice(symbol)),
    isDark ? "#52525B" : "#D4D4D8",
    isDark
  ).map(({ color }) => color);

const channels = (hex: string) =>
  [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));

describe("paintBrandColors", () => {
  it("draws Coca-Cola red, Meta blue and NVIDIA green", () => {
    const [coke, meta, nvidia] = paint(["$KOc", "$METAc", "$NVDAc"]).map(
      channels
    );

    expect(coke[0]).toBeGreaterThan(Math.max(coke[1], coke[2]) + 80);
    expect(meta[2]).toBeGreaterThan(meta[0] + 80);
    expect(nvidia[1]).toBeGreaterThan(nvidia[2] + 80);
  });

  it("never gives two drawn wedges the same colour", () => {
    for (const isDark of [true, false]) {
      const colors = paint(
        ["$METAc", "$GOOGLc", "$HOODc", "$KOc", "$TSLAc", "$NFLXc", "$RKLBc"],
        isDark
      );

      expect(new Set(colors).size).toBe(colors.length);
    }
  });

  it("draws a black logo light on dark and dark on light", () => {
    expect(paint(["$AAPLc"], true)).toEqual(["#E4E4E7"]);
    expect(paint(["$AAPLc"], false)).toEqual(["#27272A"]);
  });

  it("keeps the palette colour of a stock it does not know", () => {
    expect(paint(["$NEWc"])).toEqual(["#123456"]);
  });
});
