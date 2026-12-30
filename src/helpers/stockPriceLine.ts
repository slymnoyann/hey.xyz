import type {
  StockRange,
  TokenizedStockSeriesPoint
} from "@/helpers/tokenizedStocks";

/** A price history as a line that can be drawn, walked along and read. */

/** The line's own units; the drawing is stretched to whatever box it gets. */
export const STOCK_LINE_VIEW = { height: 300, width: 1000 } as const;
const PAD_TOP = 24;
const PAD_BOTTOM = 12;

export interface StockPriceSpot {
  timeMs: number;
  value: number;
  /** Position in the box, 0–1 from its top left corner. */
  x: number;
  y: number;
}

export interface StockPriceLine {
  area: string;
  first: StockPriceSpot;
  high: StockPriceSpot;
  last: StockPriceSpot;
  low: StockPriceSpot;
  /** The real price closest to `progress`, for reading a figure off the line. */
  nearestTo: (progress: number) => StockPriceSpot;
  path: string;
  /** Anywhere on the line, between two prices too, for moving along it. */
  spotAt: (progress: number) => StockPriceSpot;
}

/** The area under a run of evenly spaced heights (0–1), and the line itself. */
export const drawStockLine = (
  heights: readonly number[]
): { area: string; path: string } => {
  const { height, width } = STOCK_LINE_VIEW;
  const step = width / Math.max(1, heights.length - 1);
  const path = heights
    .map(
      (y, index) =>
        `${index === 0 ? "M" : "L"}${(index * step).toFixed(1)} ${(y * height).toFixed(1)}`
    )
    .join(" ");

  return { area: `${path} L${width} ${height} L0 ${height} Z`, path };
};

export const buildStockPriceLine = (
  series: readonly TokenizedStockSeriesPoint[]
): StockPriceLine | null => {
  const points = series.filter((point) => point.v > 0);
  const start = points[0];
  const end = points.at(-1);

  if (!start || !end || end.t <= start.t) {
    return null;
  }

  const values = points.map((point) => point.v);
  const min = Math.min(...values);
  const span = Math.max(...values) - min;
  const { height, width } = STOCK_LINE_VIEW;
  const plotHeight = height - PAD_TOP - PAD_BOTTOM;
  const spots = points.map(
    (point): StockPriceSpot => ({
      timeMs: point.t,
      value: point.v,
      x: (point.t - start.t) / (end.t - start.t),
      // A price that never moved runs through the middle.
      y:
        (PAD_TOP + (span > 0 ? 1 - (point.v - min) / span : 0.5) * plotHeight) /
        height
    })
  );
  const path = spots
    .map(
      ({ x, y }, index) =>
        `${index === 0 ? "M" : "L"}${(x * width).toFixed(1)} ${(y * height).toFixed(1)}`
    )
    .join(" ");

  /** Index of the last price at or before `x`. */
  const before = (x: number): number => {
    let low = 0;
    let high = spots.length - 1;

    while (high - low > 1) {
      const middle = (low + high) >> 1;

      if (spots[middle].x <= x) {
        low = middle;
      } else {
        high = middle;
      }
    }

    return low;
  };
  const clamp = (progress: number) => Math.min(1, Math.max(0, progress));

  return {
    area: `${path} L${width} ${height} L0 ${height} Z`,
    first: spots[0],
    high: spots.reduce((top, spot) => (spot.value > top.value ? spot : top)),
    last: spots[spots.length - 1],
    low: spots.reduce((top, spot) => (spot.value < top.value ? spot : top)),
    nearestTo: (progress) => {
      const x = clamp(progress);
      const index = before(x);
      const next = spots[Math.min(spots.length - 1, index + 1)];

      return next.x - x < x - spots[index].x ? next : spots[index];
    },
    path,
    spotAt: (progress) => {
      const x = clamp(progress);
      const index = before(x);
      const from = spots[index];
      const to = spots[index + 1];
      const share = clamp(to.x > from.x ? (x - from.x) / (to.x - from.x) : 1);
      const mix = (a: number, b: number) => a + (b - a) * share;

      return {
        timeMs: mix(from.timeMs, to.timeMs),
        value: mix(from.value, to.value),
        x,
        y: mix(from.y, to.y)
      };
    }
  };
};

/** Points between two days of a sketch: enough for its bends to be round. */
const SKETCH_STEPS = 12;

/**
 * The catalog's week as a line, for the moment before the real one is here. Its
 * times are only an order: a shape to start from, not something to read.
 */
export const sketchStockLine = (
  week: readonly number[] | undefined
): StockPriceLine | null =>
  buildStockPriceLine(
    (week ?? []).flatMap((value, index, days) => {
      const next = days[index + 1] ?? value;

      return Array.from(
        { length: index === days.length - 1 ? 1 : SKETCH_STEPS },
        (_, step) => {
          const share = step / SKETCH_STEPS;

          return {
            t: 1 + index * SKETCH_STEPS + step,
            v: value + (next - value) * share * share * (3 - 2 * share)
          };
        }
      );
    })
  );

const DAY_MS = 24 * 60 * 60 * 1000;

/** The shortest span, in days, that still earns a range its name. */
const RANGE_MIN_DAYS: Partial<Record<StockRange, number>> = {
  "1M": 25,
  "1Y": 330,
  "5D": 3,
  "5Y": 1650,
  "6M": 160
};

/**
 * Whether a line reaches as far back as its range says. A token's own price
 * feed can be days old, and "+16% in a month" over eight days is not true.
 */
export const fillsRange = (
  { first, last }: Pick<StockPriceLine, "first" | "last">,
  range: StockRange
): boolean =>
  last.timeMs - first.timeMs >= (RANGE_MIN_DAYS[range] ?? 0) * DAY_MS;
