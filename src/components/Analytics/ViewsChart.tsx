import { type PointerEvent, useMemo, useState } from "react";
import type { AnalyticsDayPoint } from "@/helpers/analytics/buildAccountAnalytics";
import {
  bucketChartPoints,
  niceChartMax
} from "@/helpers/analytics/chartScale";
import { formatAnalyticsDayLabel } from "@/helpers/analytics/formatAnalyticsDay";
import cn from "@/helpers/cn";
import {
  formatDisplayCount,
  formatDisplayCountFull
} from "@/helpers/formatDisplayCount";
import { SURFACE_WELL_FRAMED_CLASS } from "@/helpers/surfaceLayers";
import { formatTranslation } from "@/i18n/formatTranslation";
import type { AccountAnalyticsPageContent } from "@/i18n/locales/pages/accountAnalytics";
import type { Locale } from "@/i18n/types";

/** Wide bars get a 2px gap; long ranges need every pixel. */
const DENSE_BAR_COUNT = 60;

interface ViewsChartProps {
  content: AccountAnalyticsPageContent["chart"];
  locale: Locale;
  points: AnalyticsDayPoint[];
}

const ViewsChart = ({ content, locale, points }: ViewsChartProps) => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const bars = useMemo(() => bucketChartPoints(points), [points]);
  const scaleMax = useMemo(
    () => niceChartMax(Math.max(...bars.map((bar) => bar.viewCount), 0)),
    [bars]
  );
  const isWeekly = bars.length < points.length;
  const isDense = bars.length > DENSE_BAR_COUNT;
  const hasMissingDays = bars.some((bar) => !bar.hasData);
  const title = isWeekly ? content.weeklyLabel : content.scaleLabel;
  const active = activeIndex === null ? null : (bars[activeIndex] ?? null);

  if (bars.length === 0) {
    return null;
  }

  const rangeLabel = (bar: (typeof bars)[number]) => {
    const start = formatAnalyticsDayLabel(bar.startKey, locale);

    return bar.startKey === bar.endKey
      ? start
      : `${start} – ${formatAnalyticsDayLabel(bar.endKey, locale)}`;
  };

  const handlePointer = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / rect.width;
    setActiveIndex(
      Math.min(bars.length - 1, Math.max(0, Math.floor(ratio * bars.length)))
    );
  };

  const tickIndexes =
    bars.length > 2
      ? [0, Math.floor((bars.length - 1) / 2), bars.length - 1]
      : [0, bars.length - 1];
  const activeCenter =
    activeIndex === null ? 0 : ((activeIndex + 0.5) / bars.length) * 100;

  return (
    <figure>
      <figcaption className="text-text-secondary text-xs">{title}</figcaption>
      <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
        <div
          aria-hidden
          className="flex h-40 flex-col justify-between text-right text-text-secondary text-xs tabular-nums leading-none sm:h-48"
        >
          <span>{formatDisplayCount(scaleMax)}</span>
          <span>{formatDisplayCount(scaleMax / 2)}</span>
          <span>0</span>
        </div>
        <div
          aria-label={`${title}: ${formatDisplayCountFull(
            points.reduce((total, point) => total + point.viewCount, 0)
          )}`}
          className="relative h-40 touch-pan-y sm:h-48"
          onPointerDown={handlePointer}
          onPointerLeave={() => setActiveIndex(null)}
          onPointerMove={handlePointer}
          role="img"
        >
          <span className="absolute inset-x-0 top-0 border-border-subtle border-t" />
          <span className="absolute inset-x-0 top-1/2 border-border-subtle border-t" />
          <span className="absolute inset-x-0 bottom-0 border-border-default border-t" />
          <div
            className={cn(
              "absolute inset-0 flex items-end",
              isDense ? "gap-px" : "gap-0.5"
            )}
          >
            {bars.map((bar, index) => (
              <span
                className={cn(
                  "flex h-full min-w-0 flex-1 items-end justify-center transition-opacity duration-150 ease-standard",
                  bar.hasData ? null : "bg-surface-inset",
                  activeIndex !== null && activeIndex !== index
                    ? "opacity-40"
                    : null
                )}
                key={bar.startKey}
              >
                {bar.hasData && bar.viewCount > 0 ? (
                  <span
                    className={cn(
                      "min-h-0.5 w-full max-w-10 bg-brand-500",
                      isDense ? null : "rounded-t-[4px]"
                    )}
                    style={{ height: `${(bar.viewCount / scaleMax) * 100}%` }}
                  />
                ) : null}
              </span>
            ))}
          </div>
          {active ? (
            <span
              className="pointer-events-none absolute top-1 z-local rounded-control border border-border-default bg-surface-raised px-2.5 py-1.5 text-xs shadow-elevated"
              style={{
                left: `${activeCenter}%`,
                transform: `translateX(-${activeCenter}%)`
              }}
            >
              <span className="block whitespace-nowrap font-semibold text-text-primary tabular-nums">
                {active.hasData
                  ? formatTranslation(content.tooltipViews, {
                      count: formatDisplayCountFull(active.viewCount)
                    })
                  : content.legendNoData}
              </span>
              <span className="block whitespace-nowrap text-text-secondary">
                {rangeLabel(active)}
              </span>
            </span>
          ) : null}
        </div>
        <span />
        <div
          aria-hidden
          className="mt-2 flex justify-between gap-2 text-text-secondary text-xs tabular-nums"
        >
          {tickIndexes.map((index) => (
            <span key={bars[index].startKey}>
              {formatAnalyticsDayLabel(bars[index].startKey, locale)}
            </span>
          ))}
        </div>
      </div>
      {hasMissingDays ? (
        <p className="mt-3 flex items-center gap-1.5 text-text-secondary text-xs">
          <span className={cn(SURFACE_WELL_FRAMED_CLASS, "size-3")} />
          {content.legendNoData}
        </p>
      ) : null}
      <ul className="sr-only">
        {bars.map((bar) => (
          <li key={bar.startKey}>
            {`${rangeLabel(bar)}: ${
              bar.hasData
                ? formatDisplayCountFull(bar.viewCount)
                : content.legendNoData
            }`}
          </li>
        ))}
      </ul>
    </figure>
  );
};

export default ViewsChart;
