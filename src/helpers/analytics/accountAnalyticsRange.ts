import {
  ACCOUNT_ANALYTICS_RANGES,
  type AccountAnalyticsRangeKey,
  DEFAULT_ACCOUNT_ANALYTICS_RANGE
} from "@/data/postAnalytics";

const MS_PER_DAY = 86_400_000;
const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export interface AccountAnalyticsRange {
  days: number;
  key: AccountAnalyticsRangeKey;
}

export interface AccountAnalyticsWindow {
  /** Every UTC day key in the window, ascending. Length always equals `range.days`. */
  dayKeys: string[];
  /** Inclusive lower bound as a day key. */
  since: string;
  start: Date;
  end: Date;
}

const RANGE_BY_KEY = new Map<AccountAnalyticsRangeKey, AccountAnalyticsRange>(
  ACCOUNT_ANALYTICS_RANGES.map((range) => [range.key, range] as const)
);

export const isAccountAnalyticsRangeKey = (
  value: unknown
): value is AccountAnalyticsRangeKey =>
  typeof value === "string" &&
  RANGE_BY_KEY.has(value as AccountAnalyticsRangeKey);

export const resolveAccountAnalyticsRange = (
  key: AccountAnalyticsRangeKey
): AccountAnalyticsRange =>
  RANGE_BY_KEY.get(key) ??
  (RANGE_BY_KEY.get(DEFAULT_ACCOUNT_ANALYTICS_RANGE) as AccountAnalyticsRange);

export const startOfUtcDay = (date: Date): Date =>
  new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );

export const utcToday = (): Date => startOfUtcDay(new Date());

export const addUtcDays = (date: Date, days: number): Date =>
  new Date(date.getTime() + days * MS_PER_DAY);

export const toUtcDayKey = (date: Date): string =>
  date.toISOString().slice(0, 10);

export const parseUtcDayKey = (key: string | null | undefined): Date | null => {
  if (!key || !DAY_KEY_PATTERN.test(key)) {
    return null;
  }

  const parsed = new Date(`${key}T00:00:00.000Z`);

  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const resolveAccountAnalyticsWindow = (
  rangeKey: AccountAnalyticsRangeKey,
  today: Date = utcToday()
): AccountAnalyticsWindow => {
  const { days } = resolveAccountAnalyticsRange(rangeKey);
  const end = startOfUtcDay(today);
  const start = addUtcDays(end, -(days - 1));
  const dayKeys: string[] = [];

  for (let offset = 0; offset < days; offset += 1) {
    dayKeys.push(toUtcDayKey(addUtcDays(start, offset)));
  }

  return { dayKeys, end, since: toUtcDayKey(start), start };
};

/** Lens post timestamps arrive as seconds, milliseconds, or ISO strings. */
export const toTimestampMs = (timestamp: unknown): number | null => {
  const numeric = typeof timestamp === "number" ? timestamp : Number(timestamp);

  if (Number.isFinite(numeric) && numeric > 0) {
    // Anything this large is already milliseconds.
    return numeric > 1e11 ? numeric : numeric * 1000;
  }

  if (typeof timestamp !== "string") {
    return null;
  }

  const parsed = new Date(timestamp).getTime();

  return Number.isNaN(parsed) ? null : parsed;
};

export const toUtcDayKeyFromTimestamp = (timestamp: unknown): string | null => {
  const milliseconds = toTimestampMs(timestamp);

  return milliseconds == null ? null : toUtcDayKey(new Date(milliseconds));
};
