import { describe, expect, it } from "vitest";
import { hueFromSeed, identiconBackground } from "@/helpers/bridge/identicon";

describe("hueFromSeed", () => {
  it("is stable for the same address", () => {
    const address = "0x1008000000000000000000000000000000000008";

    expect(hueFromSeed(address)).toBe(hueFromSeed(address));
  });

  it("stays inside the hue wheel", () => {
    for (const seed of ["0x1", "0x2", "USDC", "aInkWlGHO", ""]) {
      const hue = hueFromSeed(seed);

      expect(hue).toBeGreaterThanOrEqual(0);
      expect(hue).toBeLessThan(360);
      expect(Number.isInteger(hue)).toBe(true);
    }
  });

  it("separates neighbouring addresses", () => {
    const hues = new Set(
      [
        "0x1008000000000000000000000000000000000008",
        "0x1009000000000000000000000000000000000009",
        "0x1010000000000000000000000000000000000010",
        "0x1011000000000000000000000000000000000011"
      ].map(hueFromSeed)
    );

    expect(hues.size).toBe(4);
  });
});

describe("identiconBackground", () => {
  it("paints a fixed-lightness disc so white type stays readable", () => {
    expect(identiconBackground("0xabc")).toBe(
      `hsl(${hueFromSeed("0xabc")} 52% 42%)`
    );
  });
});
