import { formatUnits } from "viem";
import { describe, expect, it } from "vitest";
import { unitsToNumber } from "@/helpers/unitsToNumber";

describe("unitsToNumber", () => {
  it("reads exactly what viem's formatUnits prints", () => {
    const units = [
      0n,
      1n,
      9n,
      99_999_999n,
      100_000_000n,
      1_000_500_000n,
      1_201_500_675n,
      123_456_789_012_345_678n,
      2n ** 64n,
      2n ** 128n - 1n,
      -1_000_500_000n
    ];

    for (const decimals of [0, 6, 8, 18]) {
      for (const amount of units) {
        expect(unitsToNumber(amount, decimals)).toBe(
          Number(formatUnits(amount, decimals))
        );
      }
    }
  });

  it("agrees on amounts of every size", () => {
    let seed = 20_261_224n;

    for (let index = 0; index < 2000; index += 1) {
      seed = (seed * 6_364_136_223_846_793_005n + 1n) % 2n ** 64n;
      const amount = seed >> BigInt(index % 60);

      expect(unitsToNumber(amount, 8)).toBe(Number(formatUnits(amount, 8)));
      expect(unitsToNumber(amount, 18)).toBe(Number(formatUnits(amount, 18)));
    }
  });
});
