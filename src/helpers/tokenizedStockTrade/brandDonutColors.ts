import { STOCK_BRAND_COLORS } from "@/data/stockBrandColors";
import {
  DONUT_NEUTRALS,
  type PortfolioDonutSlice
} from "@/helpers/tokenizedStockTrade/portfolioDonut";

/** OKLab: distances and lightness steps here match what the eye sees. */
type Lab = readonly [lightness: number, a: number, b: number];

/** Wedges drawn next to each other; only these have to be told apart. */
const NAMED_WEDGES = 8;
const MIN_DISTANCE = 0.11;
/** Lightness a wedge needs to stand off the card in each theme. */
const DARK_MIN_LIGHTNESS = 0.56;
const LIGHT_MAX_LIGHTNESS = 0.78;
/** Steps tried on a brand's own colour before giving up on it. */
const LIGHTNESS_STEPS = [0.14, -0.14, 0.24, -0.24] as const;

const toLinear = (channel: number): number =>
  channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;

const toGamma = (channel: number): number =>
  channel <= 0.0031308 ? channel * 12.92 : 1.055 * channel ** (1 / 2.4) - 0.055;

const hexToLab = (hex: string): Lab => {
  const value = Number.parseInt(hex.replace("#", ""), 16);
  const r = toLinear(((value >> 16) & 255) / 255);
  const g = toLinear(((value >> 8) & 255) / 255);
  const b = toLinear((value & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  ];
};

const labToHex = ([lightness, a, b]: Lab): string => {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;

  return `#${[
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
  ]
    .map((channel) =>
      Math.round(toGamma(Math.min(1, Math.max(0, channel))) * 255)
        .toString(16)
        .padStart(2, "0")
    )
    .join("")
    .toUpperCase()}`;
};

const distance = (left: Lab, right: Lab): number =>
  Math.hypot(left[0] - right[0], left[1] - right[1], left[2] - right[2]);

/** The brand's colours, made to stand off the card in this theme. */
const themedCandidates = (symbol: string, isDark: boolean): string[] => {
  const stored = STOCK_BRAND_COLORS[symbol.replace(/^\$/, "")];

  if (!stored) {
    return [];
  }

  return stored.split(" ").flatMap((color): readonly string[] => {
    if (color === "n") {
      return DONUT_NEUTRALS[isDark ? "dark" : "light"];
    }

    const [lightness, a, b] = hexToLab(color);
    const themed = isDark
      ? Math.max(lightness, DARK_MIN_LIGHTNESS)
      : Math.min(lightness, LIGHT_MAX_LIGHTNESS);

    return [labToHex([themed, a, b])];
  });
};

/** A company's own colour for this theme, or null when its logo has none. */
export const stockBrandColor = (
  symbol: string,
  isDark: boolean
): string | null =>
  themedCandidates(symbol, isDark).find(
    (color) => !DONUT_NEUTRALS[isDark ? "dark" : "light"].includes(color)
  ) ?? null;

/** Lighter and darker takes on a brand colour that another wedge already has. */
const shades = (color: string, isDark: boolean): string[] => {
  const [lightness, a, b] = hexToLab(color);

  return LIGHTNESS_STEPS.map((step) => lightness + step)
    .filter((next) =>
      isDark
        ? next >= DARK_MIN_LIGHTNESS && next <= 0.9
        : next <= LIGHT_MAX_LIGHTNESS && next >= 0.3
    )
    .map((next) => labToHex([next, a, b]));
};

/**
 * Repaints portfolio slices, largest first, in their companies' own colours.
 *
 * Two brands often share one (Meta and Google are both blue), so among the
 * wedges that are drawn, the companies with the fewest colours choose first and
 * the others take a different colour from their own logo, then another shade of
 * it, and only then keep the chart's palette colour they came with.
 */
export const paintBrandColors = (
  slices: readonly PortfolioDonutSlice[],
  othersColor: string,
  isDark: boolean
): PortfolioDonutSlice[] => {
  const candidates = slices.map((slice) =>
    themedCandidates(slice.symbol, isDark)
  );
  const painted = slices.map((slice, index) => ({
    ...slice,
    color: candidates[index][0] ?? slice.color
  }));
  const taken: Lab[] = [hexToLab(othersColor)];
  const isFree = (color: string): boolean => {
    const lab = hexToLab(color);
    return taken.every((other) => distance(lab, other) >= MIN_DISTANCE);
  };
  const order = painted
    .slice(0, NAMED_WEDGES)
    .map((_, index) => index)
    .sort(
      (left, right) =>
        (candidates[left].length || Number.POSITIVE_INFINITY) -
          (candidates[right].length || Number.POSITIVE_INFINITY) || left - right
    );

  for (const index of order) {
    const own = candidates[index];
    const choices = [
      ...own,
      ...own.flatMap((color) => shades(color, isDark)),
      // The palette colours of every wedge, this one's first.
      slices[index].color,
      ...slices.slice(0, NAMED_WEDGES).map((slice) => slice.color)
    ];
    const color = choices.find(isFree) ?? painted[index].color;

    painted[index].color = color;
    taken.push(hexToLab(color));
  }

  return painted;
};
