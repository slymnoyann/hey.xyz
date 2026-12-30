import { useId } from "react";
import cn from "@/helpers/cn";
import { formatStockPercent } from "@/helpers/intl/formatStockPercent";
import { useLocale } from "@/hooks/useLocale";
import type { Locale } from "@/i18n/types";

const trendTextClass = (value: number): string =>
  value > 0
    ? "text-success-text"
    : value < 0
      ? "text-danger-text"
      : "text-text-secondary";

const trendPillBgClass = (value: number): string =>
  value > 0
    ? "bg-success-500/10 dark:bg-success-500/15"
    : value < 0
      ? "bg-danger-500/10 dark:bg-danger-500/15"
      : "bg-surface-inset";

export const formatSignedPercent = (
  value: number,
  locale: Locale,
  /** One decimal, and none from 100% on, where they only add width. */
  { isShort = false }: { isShort?: boolean } = {}
): string => {
  const digits = isShort ? (Math.abs(value) >= 100 ? 0 : 1) : 2;

  return formatStockPercent(value, locale, { digits, isSigned: true });
};

/**
 * Fallback percentage change derived from a token's 7-day sparkline when no
 * 24-hour snapshot exists yet, so rows with a visible trend line also show a
 * numeric delta in the right column.
 */
export const computeSparklineChangePercent = (
  points: readonly number[]
): number | null => {
  if (points.length < 2) {
    return null;
  }

  const first = points[0];
  const last = points.at(-1);

  if (
    first === undefined ||
    last === undefined ||
    !Number.isFinite(first) ||
    !Number.isFinite(last) ||
    first <= 0
  ) {
    return null;
  }

  return ((last - first) / first) * 100;
};

/** Coloured 24-hour change, e.g. "+2,80%". Renders nothing without history. */
export const StockChangeLabel = ({
  className,
  isShort = false,
  pill = false,
  value
}: {
  className?: string;
  isShort?: boolean;
  pill?: boolean;
  value: number | null;
}) => {
  const { locale, t } = useLocale();

  if (value === null) {
    return null;
  }

  return (
    <span
      className={cn(
        "font-medium tabular-nums",
        trendTextClass(value),
        pill &&
          cn(
            "rounded-full px-1.5 py-0.5 font-semibold",
            trendPillBgClass(value)
          ),
        className
      )}
      title={t("stock.browse.sortChange")}
    >
      {formatSignedPercent(value, locale, { isShort })}
    </span>
  );
};

const SPARK_WIDTH = 64;
const SPARK_HEIGHT = 26;
/** Room above and below the line so the end dot and its halo never clip. */
const SPARK_PAD_Y = 3;

type SparkPoint = readonly [number, number];

/**
 * A monotone cubic path (Fritsch–Carlson) through the points: smooth like a
 * price chart, but it never overshoots between two days, so the curve never
 * shows a high or low the week did not have.
 */
const smoothSparkPath = (coords: readonly SparkPoint[]): string => {
  const count = coords.length;
  const slopes: number[] = [];

  for (let index = 0; index < count - 1; index++) {
    const [x0, y0] = coords[index] as SparkPoint;
    const [x1, y1] = coords[index + 1] as SparkPoint;
    slopes.push((y1 - y0) / (x1 - x0 || 1));
  }

  const tangents = coords.map((_, index) => {
    if (index === 0) return slopes[0] ?? 0;
    if (index === count - 1) return slopes[count - 2] ?? 0;
    const before = slopes[index - 1] ?? 0;
    const after = slopes[index] ?? 0;
    return before * after <= 0 ? 0 : (before + after) / 2;
  });

  for (let index = 0; index < count - 1; index++) {
    const slope = slopes[index] ?? 0;
    if (slope === 0) {
      tangents[index] = 0;
      tangents[index + 1] = 0;
      continue;
    }
    const a = (tangents[index] ?? 0) / slope;
    const b = (tangents[index + 1] ?? 0) / slope;
    const length = Math.hypot(a, b);
    if (length > 3) {
      const scale = 3 / length;
      tangents[index] = scale * a * slope;
      tangents[index + 1] = scale * b * slope;
    }
  }

  const [startX, startY] = coords[0] as SparkPoint;
  let path = `M${startX.toFixed(1)},${startY.toFixed(1)}`;

  for (let index = 0; index < count - 1; index++) {
    const [x0, y0] = coords[index] as SparkPoint;
    const [x1, y1] = coords[index + 1] as SparkPoint;
    const third = (x1 - x0) / 3;
    path += ` C${(x0 + third).toFixed(1)},${(y0 + third * (tangents[index] ?? 0)).toFixed(1)} ${(x1 - third).toFixed(1)},${(y1 - third * (tangents[index + 1] ?? 0)).toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
  }

  return path;
};

/** The last stretch of `smoothSparkPath`, as a path of its own. */
const lastSparkStretch = (line: string, from: SparkPoint): string =>
  `M${from[0].toFixed(1)},${from[1].toFixed(1)}${line.slice(line.lastIndexOf(" C"))}`;

/**
 * A week of daily prices as a smooth line. Decorative: whatever row it sits in
 * already states price and change in text.
 *
 * On its own it is coloured by where the week ended, with a dashed rule at the
 * week's open. Beside a daily change that colour argued with the figure: a red
 * line next to "+0.72%". Given `today`, the week is drawn in quiet ink and only
 * its last stretch takes the day's colour, so line and figure say one thing.
 */
export const StockSparkline = ({
  className,
  height = SPARK_HEIGHT,
  points,
  showBaseline = true,
  today,
  width = SPARK_WIDTH
}: {
  className?: string;
  /** Size in pixels. Drawn at that size, so a larger one gets no fatter line. */
  height?: number;
  points: readonly number[];
  showBaseline?: boolean;
  /** The day's change in percent; null when it is not known. */
  today?: number | null;
  width?: number;
}) => {
  const gradientId = useId();
  const isDaily = today !== undefined;

  if (points.length < 3) {
    return (
      <svg
        aria-hidden="true"
        className={cn("shrink-0 text-text-tertiary", className)}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        width={width}
      >
        <line
          stroke="currentColor"
          strokeDasharray="2.5 2.5"
          strokeLinecap="round"
          strokeOpacity="0.45"
          strokeWidth="1.25"
          x1="4"
          x2={width - 4}
          y1={height / 2}
          y2={height / 2}
        />
      </svg>
    );
  }

  const min = Math.min(...points);
  const max = Math.max(...points);
  const isFlatSeries = max === min;
  const span = max - min || 1;
  const plotHeight = height - SPARK_PAD_Y * 2;
  const step = (width - 3) / (points.length - 1);
  const toY = (point: number) =>
    isFlatSeries
      ? height / 2
      : SPARK_PAD_Y + plotHeight - ((point - min) / span) * plotHeight;
  const coords: SparkPoint[] = points.map((point, index) => [
    index * step,
    toY(point)
  ]);
  const line = smoothSparkPath(coords);
  const first = points[0] ?? 0;
  const [endX, endY] = coords.at(-1) as SparkPoint;
  const tone = trendTextClass(
    isDaily ? (today ?? 0) : (points.at(-1) ?? 0) - first
  );
  const baselineY = toY(first).toFixed(1);

  return (
    <svg
      aria-hidden="true"
      className={cn(
        "shrink-0 overflow-visible",
        isDaily ? "text-text-tertiary" : tone,
        className
      )}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      width={width}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop
            offset="0%"
            stopColor="currentColor"
            stopOpacity={isDaily ? "0.14" : "0.2"}
          />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      {showBaseline && !isDaily ? (
        <line
          className="text-text-tertiary"
          stroke="currentColor"
          strokeDasharray="1.5 2.5"
          strokeLinecap="round"
          strokeOpacity="0.6"
          strokeWidth="1"
          x1="0"
          x2={endX.toFixed(1)}
          y1={baselineY}
          y2={baselineY}
        />
      ) : null}
      <path
        d={`${line} L${endX.toFixed(1)},${height} L0,${height} Z`}
        fill={`url(#${gradientId})`}
      />
      <path
        d={line}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity={isDaily ? "0.55" : undefined}
        strokeWidth="1.75"
      />
      <g className={isDaily ? tone : undefined}>
        {isDaily ? (
          <path
            d={lastSparkStretch(line, coords.at(-2) as SparkPoint)}
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="2.25"
          />
        ) : null}
        <circle
          cx={endX.toFixed(1)}
          cy={endY.toFixed(1)}
          fill="currentColor"
          fillOpacity="0.18"
          r="4.5"
        />
        <circle
          cx={endX.toFixed(1)}
          cy={endY.toFixed(1)}
          fill="currentColor"
          r="2.25"
        />
      </g>
    </svg>
  );
};
