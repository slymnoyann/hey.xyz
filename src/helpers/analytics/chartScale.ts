import type { AnalyticsDayPoint } from "@/helpers/analytics/buildAccountAnalytics";

/** Past this many days a daily bar is too thin to read, so weeks are drawn. */
const MAX_DAILY_BARS = 92;
const NICE_STEPS = [1, 1.2, 1.6, 2, 2.5, 3, 4, 5, 6, 8, 10];

/** The first round, evenly halvable number at or above the largest bar. */
export const niceChartMax = (value: number): number => {
  if (value <= 2) {
    return 2;
  }

  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step =
    NICE_STEPS.find((candidate) => candidate * magnitude >= value) ?? 10;
  const max = Math.round(step * magnitude);

  return max % 2 === 0 ? max : max + 1;
};

export interface ChartBar {
  endKey: string;
  hasData: boolean;
  startKey: string;
  viewCount: number;
}

export const bucketChartPoints = (
  points: readonly AnalyticsDayPoint[]
): ChartBar[] => {
  const size = points.length > MAX_DAILY_BARS ? 7 : 1;
  const bars: ChartBar[] = [];

  // Counted back from today, so only the oldest week can be a short one.
  for (let end = points.length; end > 0; end -= size) {
    const days = points.slice(Math.max(0, end - size), end);
    bars.unshift({
      endKey: days[days.length - 1].dayKey,
      hasData: days.some((day) => day.hasData),
      startKey: days[0].dayKey,
      viewCount: days.reduce((total, day) => total + day.viewCount, 0)
    });
  }

  return bars;
};
