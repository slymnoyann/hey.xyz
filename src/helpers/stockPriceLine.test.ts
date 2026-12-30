import { describe, expect, it } from "vitest";
import { buildStockPriceLine, fillsRange } from "@/helpers/stockPriceLine";

const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

/** NVIDIA at both ends of five years, with the 2022 low between. */
const FIVE_YEARS = [
  { t: day("2021-12-30"), v: 27.28 },
  { t: day("2022-10-14"), v: 11.22 },
  { t: day("2026-12-24"), v: 142.01 }
];
const LOW_AT =
  (FIVE_YEARS[1].t - FIVE_YEARS[0].t) / (FIVE_YEARS[2].t - FIVE_YEARS[0].t);

describe("buildStockPriceLine", () => {
  const line = buildStockPriceLine(FIVE_YEARS);

  it("runs from the first price to the last", () => {
    expect(line?.spotAt(0)).toEqual(line?.first);
    expect(line?.spotAt(1).value).toBeCloseTo(142.01, 6);
    expect(line?.last.x).toBe(1);
  });

  it("goes through the losses on the way, not around them", () => {
    expect(line?.spotAt(LOW_AT).value).toBeCloseTo(11.22, 2);
    // Lower prices sit lower in the box.
    expect(line?.low.y).toBeGreaterThan(line?.first.y ?? 1);
    expect(line?.high.y).toBeLessThan(line?.first.y ?? 0);
  });

  it("moves between prices but only reads real ones", () => {
    const between = LOW_AT / 3;

    expect(line?.spotAt(between).value).toBeLessThan(27.28);
    expect(line?.spotAt(between).value).toBeGreaterThan(11.22);
    expect(line?.nearestTo(between).value).toBe(27.28);
    expect(line?.nearestTo(LOW_AT * 0.9).value).toBe(11.22);
    expect(line?.nearestTo(0.99).value).toBe(142.01);
  });

  it("stays on the line however far the finger goes", () => {
    expect(line?.spotAt(-3)).toEqual(line?.spotAt(0));
    expect(line?.nearestTo(9)).toEqual(line?.last);
  });

  it("draws nothing without two prices", () => {
    expect(buildStockPriceLine([])).toBeNull();
    expect(buildStockPriceLine(FIVE_YEARS.slice(0, 1))).toBeNull();
    expect(
      buildStockPriceLine([
        { t: 1, v: 0 },
        { t: 2, v: 5 }
      ])
    ).toBeNull();
  });

  it("runs a price that never moved through the middle", () => {
    const flat = buildStockPriceLine([
      { t: 1, v: 5 },
      { t: 2, v: 5 }
    ]);

    expect(flat?.first.y).toBeGreaterThan(0.4);
    expect(flat?.first.y).toBeLessThan(0.6);
  });
});

describe("fillsRange", () => {
  const day = 24 * 60 * 60 * 1000;
  const over = (days: number) => ({
    first: { timeMs: 0, value: 1, x: 0, y: 1 },
    last: { timeMs: days * day, value: 2, x: 1, y: 0 }
  });

  it("denies a month to eight days of prices", () => {
    expect(fillsRange(over(8), "1M")).toBe(false);
    expect(fillsRange(over(22), "1M")).toBe(false);
    expect(fillsRange(over(29), "1M")).toBe(true);
  });

  it("allows for weekends, holidays and weekly points", () => {
    expect(fillsRange(over(4), "5D")).toBe(true);
    expect(fillsRange(over(180), "6M")).toBe(true);
    expect(fillsRange(over(358), "1Y")).toBe(true);
    expect(fillsRange(over(1820), "5Y")).toBe(true);
  });

  it("takes a day, the year so far and everything as they come", () => {
    for (const range of ["1D", "YTD", "MAX"] as const) {
      expect(fillsRange(over(0.2), range)).toBe(true);
    }
  });
});
