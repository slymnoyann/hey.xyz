export interface UsMarketStatus {
  isOpen: boolean;
  /** Whole minutes until the next regular-session open or close. */
  minutesUntilChange: number;
}

const MARKET_OPEN_MINUTES = 9 * 60 + 30; // 09:30 ET
const MARKET_CLOSE_MINUTES = 16 * 60; // 16:00 ET
const MINUTES_PER_DAY = 24 * 60;

const WEEKDAY_INDEX: Record<string, number> = {
  Fri: 5,
  Mon: 1,
  Sat: 6,
  Sun: 0,
  Thu: 4,
  Tue: 2,
  Wed: 3
};

const etFormatter =
  typeof Intl !== "undefined"
    ? new Intl.DateTimeFormat("en-US", {
        hour: "2-digit",
        hour12: false,
        minute: "2-digit",
        timeZone: "America/New_York",
        weekday: "short"
      })
    : null;

/**
 * Computes NYSE/NASDAQ regular session status (Mon–Fri 09:30–16:00 ET) and
 * minutes until the next open/close transition.
 */
export const getUsMarketStatus = (now: Date = new Date()): UsMarketStatus => {
  if (!etFormatter) {
    return { isOpen: false, minutesUntilChange: 0 };
  }

  const parts = etFormatter.formatToParts(now);
  const weekdayStr = parts.find((p) => p.type === "weekday")?.value ?? "Mon";
  const hourRaw = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  const hour = hourRaw === 24 ? 0 : hourRaw;
  const weekday = WEEKDAY_INDEX[weekdayStr] ?? 1;
  const currentMinutes = hour * 60 + minute;

  const isWeekday = weekday >= 1 && weekday <= 5;

  if (
    isWeekday &&
    currentMinutes >= MARKET_OPEN_MINUTES &&
    currentMinutes < MARKET_CLOSE_MINUTES
  ) {
    return {
      isOpen: true,
      minutesUntilChange: MARKET_CLOSE_MINUTES - currentMinutes
    };
  }

  // Before open on a weekday
  if (isWeekday && currentMinutes < MARKET_OPEN_MINUTES) {
    return {
      isOpen: false,
      minutesUntilChange: MARKET_OPEN_MINUTES - currentMinutes
    };
  }

  // After close on Mon–Thu -> opens next day 09:30
  if (weekday >= 1 && weekday <= 4) {
    return {
      isOpen: false,
      minutesUntilChange: MINUTES_PER_DAY - currentMinutes + MARKET_OPEN_MINUTES
    };
  }

  // Friday after close -> 3 days until Monday 09:30
  if (weekday === 5) {
    return {
      isOpen: false,
      minutesUntilChange:
        MINUTES_PER_DAY -
        currentMinutes +
        2 * MINUTES_PER_DAY +
        MARKET_OPEN_MINUTES
    };
  }

  // Saturday -> 2 days until Monday 09:30
  if (weekday === 6) {
    return {
      isOpen: false,
      minutesUntilChange:
        MINUTES_PER_DAY - currentMinutes + MINUTES_PER_DAY + MARKET_OPEN_MINUTES
    };
  }

  // Sunday -> 1 day until Monday 09:30
  return {
    isOpen: false,
    minutesUntilChange: MINUTES_PER_DAY - currentMinutes + MARKET_OPEN_MINUTES
  };
};

export const formatMarketCountdown = (
  minutes: number,
  locale: string
): string => {
  const safe = Math.max(1, Math.round(minutes));
  const days = Math.floor(safe / MINUTES_PER_DAY);
  const hours = Math.floor((safe % MINUTES_PER_DAY) / 60);
  const mins = safe % 60;
  const isTr = locale.startsWith("tr");

  if (days > 0) {
    return isTr ? `${days}g ${hours}s` : `${days}d ${hours}h`;
  }
  if (hours > 0) {
    return isTr
      ? mins > 0
        ? `${hours}s ${mins}dk`
        : `${hours}s`
      : mins > 0
        ? `${hours}h ${mins}m`
        : `${hours}h`;
  }
  return isTr ? `${mins}dk` : `${mins}m`;
};
