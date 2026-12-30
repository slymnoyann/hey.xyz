import { roundUsdToCents } from "@/helpers/tokenizedStockTrade/holdings";

/**
 * Segment colours for the portfolio donut, with light and dark variants. Stocks
 * are repainted in their brand's colours (`paintBrandColors`); asset classes
 * and stocks without a known one keep these. The order keeps neighbouring
 * wedges, which are neighbours in this list too, far apart in hue.
 *
 * The grey entry is reserved for the collapsed "others" wedge, so the largest
 * wedge of a wide portfolio stays in the background. A named slice must never
 * be handed it; `namedDonutColors` is what the ring actually draws from.
 */
const DONUT_COLORS_LIGHT = [
  "#3B82F6",
  "#8B5CF6",
  "#F59E0B",
  "#D4D4D8",
  "#EC4899",
  "#14B8A6",
  "#F97316",
  "#0EA5E9",
  "#A855F7",
  "#EAB308"
] as const;

const DONUT_COLORS_DARK = [
  "#60A5FA",
  "#A78BFA",
  "#FBBF24",
  "#F472B6",
  "#2DD4BF",
  "#FB923C",
  "#38BDF8",
  "#C084FC",
  "#FACC15",
  "#52525B"
] as const;

/** What a black or white logo is drawn in, so it shows on either theme. */
export const DONUT_NEUTRALS: Record<"dark" | "light", readonly string[]> = {
  dark: ["#E4E4E7", "#A1A1AA"],
  light: ["#27272A", "#71717A"]
};

const DONUT_OTHERS_INDEX_LIGHT = 3;
const DONUT_OTHERS_INDEX_DARK = 9;

/** Grey used for the collapsed "others" slice. Chart data, not chrome. */
export const donutOthersColor = (theme: string): string =>
  theme === "dark"
    ? DONUT_COLORS_DARK[DONUT_OTHERS_INDEX_DARK]
    : DONUT_COLORS_LIGHT[DONUT_OTHERS_INDEX_LIGHT];

/** Named-slice palette: the full ring minus the reserved "others" colour. */
const namedDonutColors = (isDark: boolean): readonly string[] => {
  const palette = isDark ? DONUT_COLORS_DARK : DONUT_COLORS_LIGHT;
  const othersIndex = isDark
    ? DONUT_OTHERS_INDEX_DARK
    : DONUT_OTHERS_INDEX_LIGHT;

  return palette.filter((_, index) => index !== othersIndex);
};

export interface PortfolioDonutSliceInput {
  amount: number;
  iconUrl: string | null;
  name?: string;
  symbol: string;
  valueUsd: number | null;
}

export interface PortfolioDonutSlice {
  color: string;
  fraction: number;
  iconUrl: string | null;
  name: string;
  symbol: string;
}

/**
 * Build donut slices ordered by weight. The ring shares must be one unit: a
 * priced row weighed in USD next to an unpriced row weighed in token counts
 * makes every percentage meaningless, which is what happened before. So a
 * partially priced portfolio sizes the ring from the priced rows only — the same
 * set the headline total covers — and only falls back to amounts when nothing
 * is priced at all. Rows that end up with no share are dropped instead of
 * drawing a zero-width wedge with a label.
 *
 * Weights are the cents each row prints, not the raw float, so a percentage here
 * divides the same numbers the reader can see in the list: a row reading $5.47
 * over a $35.28 total is exactly 15.5%, and the ring has to agree.
 */
export const buildPortfolioDonutSlices = (
  rows: PortfolioDonutSliceInput[],
  totalValueUsd: number,
  isDark: boolean
): PortfolioDonutSlice[] => {
  if (rows.length === 0) {
    return [];
  }

  const colors = namedDonutColors(isDark);
  const usdWeights = rows.map((row) =>
    totalValueUsd > 0 && row.valueUsd !== null && row.valueUsd > 0
      ? roundUsdToCents(row.valueUsd)
      : 0
  );
  const usdTotal = usdWeights.reduce((sum, weight) => sum + weight, 0);
  const amountWeights = rows.map((row) => (row.amount > 0 ? row.amount : 0));
  const amountTotal = amountWeights.reduce((sum, weight) => sum + weight, 0);

  const weights = usdTotal > 0 ? usdWeights : amountWeights;
  const weightTotal = usdTotal > 0 ? usdTotal : amountTotal;
  const useEqual = !(weightTotal > 0);

  return rows.flatMap((row, index) => {
    const fraction = useEqual
      ? 1 / rows.length
      : (weights[index] ?? 0) / weightTotal;

    if (!(fraction > 0)) {
      return [];
    }

    return [
      {
        color: colors[index % colors.length] ?? colors[0],
        fraction,
        iconUrl: row.iconUrl,
        name: row.name?.trim() || row.symbol,
        symbol: row.symbol
      }
    ];
  });
};

/**
 * Percentages for the printed labels, in tenths of a percent, adding up to
 * exactly 100.0.
 *
 * Rounding each fraction on its own drifts: three labels came out as
 * 79.6 + 15.2 + 5.3 = 100.1. The largest-remainder pass hands the leftover
 * tenths to the slices that lost the most to rounding, so the ring's labels
 * always close at 100.
 */
export const donutPercentTenths = (fractions: readonly number[]): number[] => {
  if (fractions.length === 0) {
    return [];
  }

  const positive = fractions.map((fraction) =>
    Math.max(0, Number.isFinite(fraction) ? fraction : 0)
  );
  const weightTotal = positive.reduce((sum, value) => sum + value, 0);

  if (!(weightTotal > 0)) {
    return fractions.map(() => 0);
  }

  // Normalise first: a ring built from rounded weights can sum to 1.0000001, and
  // dividing by its own total keeps the leftover a positive remainder instead of
  // an amount to claw back.
  const exact = positive.map((fraction) => (fraction / weightTotal) * 1000);
  const tenths = exact.map(Math.floor);
  let leftover = 1000 - tenths.reduce((sum, value) => sum + value, 0);

  const byRemainder = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort(
      (left, right) =>
        right.remainder - left.remainder || left.index - right.index
    );

  for (let cursor = 0; leftover > 0 && cursor < byRemainder.length; cursor++) {
    const target = byRemainder[cursor];
    tenths[target.index] = (tenths[target.index] ?? 0) + 1;
    leftover -= 1;
  }

  return tenths;
};

/**
 * Named slices on the breakdown chart; the rest fold into one wedge.
 *
 * The floor keeps hairline slivers out of the legend, but a portfolio of many
 * mid-sized positions used to fold everything below 3.5% and leave a 79% "others"
 * wedge next to two names — technically true, useless as a breakdown. At 1% a
 * diversified portfolio names its top holdings, and the minimum keeps a handful
 * of names even when the cap is not reached.
 */
const LABELED_SLICE_LIMIT = 7;
const LABELED_SLICE_MIN_FRACTION = 0.01;
const LABELED_SLICE_MIN_NAMED = 3;

export const collapseDonutSlicesForLabels = (
  slices: readonly PortfolioDonutSlice[],
  othersLabel: string,
  othersColor: string,
  limit = LABELED_SLICE_LIMIT
): PortfolioDonutSlice[] => {
  const sorted = slices.toSorted(
    (left, right) => right.fraction - left.fraction
  );
  const named: PortfolioDonutSlice[] = [];
  let othersFraction = 0;

  for (const slice of sorted) {
    if (
      named.length < limit &&
      (slice.fraction >= LABELED_SLICE_MIN_FRACTION ||
        named.length < LABELED_SLICE_MIN_NAMED)
    ) {
      named.push(slice);
      continue;
    }

    othersFraction += slice.fraction;
  }

  if (othersFraction > 0.0001) {
    named.push({
      color: othersColor,
      fraction: othersFraction,
      iconUrl: null,
      name: othersLabel,
      symbol: ""
    });
  }

  return named.sort((left, right) => right.fraction - left.fraction);
};

export interface DonutArcLayout {
  endAngle: number;
  midAngle: number;
  startAngle: number;
}

/** Sweep layout shared by the ring and the labels around it. */
export const layoutDonutArcs = (
  fractions: readonly number[],
  gapDegrees: number
): DonutArcLayout[] => {
  let angle = 0;
  const gap = fractions.length > 1 ? gapDegrees : 0;

  return fractions.map((fraction) => {
    const sweep = Math.max(fraction * 360 - gap, 0.01);
    const startAngle = angle;
    const endAngle = angle + sweep;
    angle += fraction * 360;

    return {
      endAngle,
      midAngle: (startAngle + endAngle) / 2,
      startAngle
    };
  });
};

export const polarToCartesian = (
  centerX: number,
  centerY: number,
  radius: number,
  angleDegrees: number
): { x: number; y: number } => {
  const radians = ((angleDegrees - 90) * Math.PI) / 180;

  return {
    x: centerX + radius * Math.cos(radians),
    y: centerY + radius * Math.sin(radians)
  };
};

/**
 * Logo diameter in viewBox units: capped by ring thickness, scaled by the
 * chord length so a large blue Apple slice gets a bigger mark than a sliver.
 */
export const computeDonutLogoSize = (
  fraction: number,
  ringRadius: number,
  strokeWidth: number
): number => {
  if (!(fraction > 0)) {
    return 0;
  }

  const sweepRadians = fraction * 2 * Math.PI;
  const chord = 2 * ringRadius * Math.sin(Math.min(sweepRadians, Math.PI) / 2);
  const byArc = chord * 0.55;
  const byStroke = strokeWidth * 0.72;

  return Math.min(byArc, byStroke);
};

/**
 * Open arc for a stroke-based ring. Full circles use a dedicated path so SVG
 * does not collapse a 360° sweep into nothing.
 */
export const describeDonutArc = (
  centerX: number,
  centerY: number,
  radius: number,
  startAngle: number,
  endAngle: number
): string => {
  const sweep = endAngle - startAngle;

  if (sweep >= 359.999) {
    const start = polarToCartesian(centerX, centerY, radius, 0);
    const mid = polarToCartesian(centerX, centerY, radius, 180);

    return [
      `M ${start.x} ${start.y}`,
      `A ${radius} ${radius} 0 1 1 ${mid.x} ${mid.y}`,
      `A ${radius} ${radius} 0 1 1 ${start.x} ${start.y}`
    ].join(" ");
  }

  const start = polarToCartesian(centerX, centerY, radius, endAngle);
  const end = polarToCartesian(centerX, centerY, radius, startAngle);
  const largeArcFlag = sweep > 180 ? 1 : 0;

  return [
    `M ${start.x} ${start.y}`,
    `A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`
  ].join(" ");
};

export interface RingChipFrame {
  centerX: number;
  centerY: number;
  chipHeight: number;
  gap: number;
  height: number;
  outerRadius: number;
  /** How far a chip's inner edge reaches over the ring. */
  overlap: number;
}

export interface RingChipPlacement {
  /** "center" sits astride `x`; the other sides grow away from the ring. */
  side: "center" | "left" | "right";
  /** The chip's inner edge, or its middle when centred. */
  x: number;
  /** The chip's vertical middle. */
  y: number;
}

/**
 * Seats a logo chip on each wedge. Neighbours on one side are pushed apart
 * until none overlap, then every chip is slid back against the curve at its
 * final height, so a run of thin wedges still reads as belonging to the ring.
 */
export const placeRingChips = (
  midAngles: readonly number[],
  frame: RingChipFrame
): RingChipPlacement[] => {
  const { centerX, centerY, chipHeight, gap, height, outerRadius, overlap } =
    frame;

  if (midAngles.length === 1) {
    return [{ side: "center", x: centerX, y: centerY + outerRadius }];
  }

  const top = chipHeight / 2;
  const bottom = height - chipHeight / 2;
  const step = chipHeight + gap;
  const drafts = midAngles.map((midAngle, index) => {
    const point = polarToCartesian(centerX, centerY, outerRadius, midAngle);

    return {
      index,
      side: midAngle % 360 < 180 ? ("right" as const) : ("left" as const),
      y: Math.min(bottom, Math.max(top, point.y))
    };
  });

  for (const side of ["left", "right"] as const) {
    const column = drafts
      .filter((draft) => draft.side === side)
      .sort((a, b) => a.y - b.y);

    for (let i = 1; i < column.length; i += 1) {
      column[i].y = Math.max(column[i].y, column[i - 1].y + step);
    }

    // Whatever ran past the bottom is pushed back up through the column.
    let limit = bottom;
    for (let i = column.length - 1; i >= 0; i -= 1) {
      column[i].y = Math.min(column[i].y, limit);
      limit = column[i].y - step;
    }
  }

  return drafts.map(({ side, y }) => {
    const offsetY = y - centerY;
    const reach = Math.sqrt(Math.max(0, outerRadius ** 2 - offsetY ** 2));
    const inset = Math.max(gap / 2, reach - overlap);

    return { side, x: side === "right" ? centerX + inset : centerX - inset, y };
  });
};
