import { describe, expect, it } from "vitest";
import {
  buildPortfolioDonutSlices,
  collapseDonutSlicesForLabels,
  computeDonutLogoSize,
  describeDonutArc,
  donutOthersColor,
  donutPercentTenths,
  type PortfolioDonutSliceInput,
  placeRingChips
} from "@/helpers/tokenizedStockTrade/portfolioDonut";

describe("buildPortfolioDonutSlices", () => {
  it("weights slices by USD value and keeps icon urls", () => {
    const slices = buildPortfolioDonutSlices(
      [
        {
          amount: 1,
          iconUrl: "https://example.com/aapl.png",
          symbol: "$AAPLc",
          valueUsd: 75
        },
        { amount: 1, iconUrl: null, symbol: "$METAc", valueUsd: 25 }
      ],
      100,
      false
    );

    expect(slices).toHaveLength(2);
    expect(slices[0]?.fraction).toBe(0.75);
    expect(slices[1]?.fraction).toBe(0.25);
    expect(slices[0]?.color).toBe("#3B82F6");
    expect(slices[0]?.iconUrl).toBe("https://example.com/aapl.png");
  });

  it("falls back to equal slices when nothing is priced", () => {
    const slices = buildPortfolioDonutSlices(
      [
        { amount: 0, iconUrl: null, symbol: "$AAPLc", valueUsd: null },
        { amount: 0, iconUrl: null, symbol: "$METAc", valueUsd: null }
      ],
      0,
      true
    );

    expect(slices[0]?.fraction).toBe(0.5);
    expect(slices[1]?.fraction).toBe(0.5);
    expect(slices[0]?.color).toBe("#60A5FA");
  });

  /**
   * A ring must not weigh USD against token counts. A 1000-token position with
   * no price used to take 93% of a portfolio whose actual value sat in the
   * priced row, so the chart contradicted the total above it.
   */
  it("keeps a partially priced ring in USD only", () => {
    const slices = buildPortfolioDonutSlices(
      [
        { amount: 1, iconUrl: null, symbol: "$AAPLc", valueUsd: 75 },
        { amount: 1000, iconUrl: null, symbol: "$UNPRICEDc", valueUsd: null }
      ],
      75,
      false
    );

    expect(slices).toHaveLength(1);
    expect(slices[0]?.symbol).toBe("$AAPLc");
    expect(slices[0]?.fraction).toBe(1);
  });

  it("drops a zero-weight slice instead of drawing it", () => {
    const slices = buildPortfolioDonutSlices(
      [
        { amount: 1, iconUrl: null, symbol: "$AAPLc", valueUsd: 0 },
        { amount: 1, iconUrl: null, symbol: "$METAc", valueUsd: 10 }
      ],
      10,
      false
    );

    expect(slices.map((slice) => slice.symbol)).toEqual(["$METAc"]);
  });
});

describe("collapseDonutSlicesForLabels", () => {
  const position = (
    name: string,
    valueUsd: number
  ): PortfolioDonutSliceInput => ({
    amount: 1,
    iconUrl: null,
    name,
    symbol: `$${name}`,
    valueUsd
  });

  it("keeps large slices and folds the tail into Others", () => {
    const slices = buildPortfolioDonutSlices(
      [
        position("SpaceX", 50),
        position("TSMC", 8),
        position("Meta", 1),
        position("Apple", 1),
        position("Amazon", 1),
        position("Dust", 0.01)
      ],
      61.01,
      false
    );
    const labeled = collapseDonutSlicesForLabels(slices, "Others", "#A8A29E");
    const others = labeled.find((slice) => slice.name === "Others");

    expect(labeled.some((slice) => slice.name === "SpaceX")).toBe(true);
    expect(others).toBeDefined();
    // Only the sliver folds, so the wedge stays small instead of swallowing the
    // portfolio.
    expect((others?.fraction ?? 0) * 100).toBeLessThan(0.1);
  });

  /**
   * The reported bug: 57 mid-sized positions, every one under 3.5%, left two
   * names and a 79% "Others" wedge. The breakdown has to name the top holdings
   * it has room for.
   */
  it("names the top holdings of a diversified portfolio", () => {
    const values = [5.34, 1.85, 1.03, 1, 1, 0.99, 0.9, 0.84, 0.65, 0.61];
    const slices = buildPortfolioDonutSlices(
      values.map((value, index) => position(`P${index}`, value)),
      values.reduce((sum, value) => sum + value, 0),
      false
    );
    const labeled = collapseDonutSlicesForLabels(slices, "Others", "#A8A29E");
    const others = labeled.find((slice) => slice.name === "Others");

    expect(labeled).toHaveLength(8);
    expect((others?.fraction ?? 0) * 100).toBeLessThan(80);
  });

  it("still names a few slices when every one is a sliver", () => {
    const slices = buildPortfolioDonutSlices(
      Array.from({ length: 200 }, (_, index) => position(`P${index}`, 1)),
      200,
      false
    );
    const labeled = collapseDonutSlicesForLabels(slices, "Others", "#A8A29E");

    expect(labeled.filter((slice) => slice.name !== "Others")).toHaveLength(3);
  });
});

describe("buildPortfolioDonutSlices colors", () => {
  const position = (
    name: string,
    valueUsd: number
  ): PortfolioDonutSliceInput => ({
    amount: 1,
    iconUrl: null,
    name,
    symbol: `$${name}`,
    valueUsd
  });

  /**
   * The "others" taupe was also palette entry 4, so the fourth-largest holding
   * and the collapsed wedge were painted the same colour.
   */
  it("never hands a named slice the others colour", () => {
    const rows = [
      position("A", 40),
      position("B", 30),
      position("C", 20),
      position("D", 10)
    ];
    const light = buildPortfolioDonutSlices(rows, 100, false);
    const dark = buildPortfolioDonutSlices(rows, 100, true);

    expect(
      light.every((slice) => slice.color !== donutOthersColor("light"))
    ).toBe(true);
    expect(
      dark.every((slice) => slice.color !== donutOthersColor("dark"))
    ).toBe(true);
    expect(new Set(light.map((slice) => slice.color)).size).toBe(4);
    expect(new Set(dark.map((slice) => slice.color)).size).toBe(4);
  });
});

describe("donutPercentTenths", () => {
  it("rounds to one decimal and closes at exactly 100", () => {
    const tenths = donutPercentTenths([0.7952, 0.1521, 0.0527]);

    expect(tenths.reduce((sum, value) => sum + value, 0)).toBe(1000);
    expect(tenths.map((value) => value / 10)).toEqual([79.5, 15.2, 5.3]);
  });

  it("keeps a whole ring at 100", () => {
    expect(donutPercentTenths([1])).toEqual([1000]);
  });

  it("handles an empty ring", () => {
    expect(donutPercentTenths([])).toEqual([]);
  });

  it("normalises fractions that do not sum to one", () => {
    const tenths = donutPercentTenths([0.5, 0.5, 0.02]);

    expect(tenths.reduce((sum, value) => sum + value, 0)).toBe(1000);
  });
});

describe("computeDonutLogoSize", () => {
  it("gives a larger mark to a bigger slice", () => {
    const large = computeDonutLogoSize(0.4, 39, 22);
    const small = computeDonutLogoSize(0.05, 39, 22);

    expect(large).toBeGreaterThan(small);
    expect(large).toBeLessThanOrEqual(22 * 0.72);
  });
});

describe("describeDonutArc", () => {
  it("draws a closed path for a full ring", () => {
    const path = describeDonutArc(28, 28, 20, 0, 360);

    expect(path.startsWith("M ")).toBe(true);
    expect(path).toContain("A 20 20");
  });
});

describe("placeRingChips", () => {
  const frame = {
    centerX: 160,
    centerY: 118,
    chipHeight: 28,
    gap: 6,
    height: 236,
    outerRadius: 98,
    overlap: 10
  };

  it("centres the only chip under the ring", () => {
    expect(placeRingChips([180], frame)).toEqual([
      { side: "center", x: 160, y: 216 }
    ]);
  });

  it("keeps a crowded side apart and inside the frame", () => {
    // One big wedge, then seven thin ones crowded near the top left.
    const chips = placeRingChips(
      [150, 310, 316, 322, 330, 338, 346, 355],
      frame
    );
    const left = chips
      .filter((chip) => chip.side === "left")
      .map((chip) => chip.y)
      .sort((a, b) => a - b);

    expect(left).toHaveLength(7);
    expect(left[0]).toBeGreaterThanOrEqual(14);
    expect(left.at(-1)).toBeLessThanOrEqual(222);
    for (let i = 1; i < left.length; i += 1) {
      expect(left[i] - left[i - 1]).toBeGreaterThanOrEqual(34);
    }
  });

  it("seats a chip against the ring on the side of its wedge", () => {
    const [right, left] = placeRingChips([90, 270], frame);
    expect(right).toMatchObject({ side: "right", x: 248 });
    expect(left).toMatchObject({ side: "left", x: 72 });
  });
});
