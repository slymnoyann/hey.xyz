/**
 * Whether the US equity market is in its regular session (9:30–16:00 New York
 * time, weekdays, NYSE full-day holidays excluded). Tokenized stock prices are
 * the underlying share's NAV, so they only move while this is true.
 *
 * Early-close days are treated as full days. Holidays are listed for the years
 * the catalog has existed; a year missing from the list falls back to the
 * weekday rule rather than guessing.
 */
const NYSE_HOLIDAYS = new Set([
  "2026-01-01",
  "2026-01-19",
  "2026-02-16",
  "2026-04-03",
  "2026-05-25",
  "2026-06-19",
  "2026-07-03",
  "2026-09-07",
  "2026-11-26",
  "2026-12-25",
  "2027-01-01",
  "2027-01-18",
  "2027-02-15",
  "2027-03-26",
  "2027-05-31",
  "2027-06-18",
  "2027-07-05",
  "2027-09-06",
  "2027-11-25",
  "2027-12-24"
]);

const OPEN_MINUTE = 9 * 60 + 30;
const CLOSE_MINUTE = 16 * 60;

const NEW_YORK_PARTS = new Intl.DateTimeFormat("en-US", {
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
  minute: "2-digit",
  month: "2-digit",
  timeZone: "America/New_York",
  weekday: "short",
  year: "numeric"
});

const newYorkParts = (date: Date): Record<string, string> =>
  Object.fromEntries(
    NEW_YORK_PARTS.formatToParts(date).map((part) => [part.type, part.value])
  );

const isTradingDay = (parts: Record<string, string>): boolean =>
  parts.weekday !== "Sat" &&
  parts.weekday !== "Sun" &&
  !NYSE_HOLIDAYS.has(`${parts.year}-${parts.month}-${parts.day}`);

export const isUsMarketOpen = (date: Date = new Date()): boolean => {
  const parts = newYorkParts(date);

  if (!isTradingDay(parts)) {
    return false;
  }

  const minute = Number(parts.hour) * 60 + Number(parts.minute);

  return minute >= OPEN_MINUTE && minute < CLOSE_MINUTE;
};

const HOUR_MS = 60 * 60 * 1000;
/** From 20:00 New York time the feeds already price the next day's session. */
const NEXT_SESSION_SHIFT_MS = 4 * HOUR_MS;
/** Longer than any run of holidays and weekends. */
const MAX_CLOSED_HOURS = 24 * 7;

/**
 * Whether the onchain price of a tokenized stock stands still. It is published
 * around the clock on trading days, 20:00 to 20:00 New York time, and holds
 * the last value over weekends and holidays.
 */
export const isStockPriceFrozen = (date: Date = new Date()): boolean =>
  !isTradingDay(newYorkParts(new Date(date.getTime() + NEXT_SESSION_SHIFT_MS)));

/** When a frozen price starts moving again; null while it already moves. */
export const nextStockPriceStart = (date: Date = new Date()): Date | null => {
  if (!isStockPriceFrozen(date)) {
    return null;
  }

  // Sessions start on the hour, so stepping whole hours lands exactly on it.
  const from = Math.ceil(date.getTime() / HOUR_MS) * HOUR_MS;

  for (let hour = 0; hour <= MAX_CLOSED_HOURS; hour += 1) {
    const candidate = new Date(from + hour * HOUR_MS);

    if (!isStockPriceFrozen(candidate)) {
      return candidate;
    }
  }

  return null;
};
