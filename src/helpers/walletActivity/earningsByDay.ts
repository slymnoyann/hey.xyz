import type { WalletEarningItem } from "@/helpers/walletActivity/types";

export interface EarningsDay {
  /** Newest first. */
  items: WalletEarningItem[];
  /** The reader's own midnight, in milliseconds. */
  start: number;
  totalWei: bigint;
}

const startOfDay = (moment: number, daysBack = 0): number => {
  const date = new Date(moment);

  // By the calendar, not by 24 hours: a day is 23 or 25 of them twice a year.
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() - daysBack
  ).getTime();
};

/** Payments, newest first, as days of the reader's own calendar. */
export const groupEarningsByDay = (
  items: readonly WalletEarningItem[]
): EarningsDay[] => {
  const days: EarningsDay[] = [];

  for (const item of items) {
    const start = startOfDay(item.timestamp);
    const last = days.at(-1);

    if (last?.start === start) {
      last.items.push(item);
      last.totalWei += item.amountWei;
    } else {
      days.push({ items: [item], start, totalWei: item.amountWei });
    }
  }

  return days;
};

/**
 * Without the day the history read so far begins in the middle of: half a day
 * would pass for a poor one. It is shown once the rest of it is there.
 */
export const wholeEarningsDays = (
  days: readonly EarningsDay[],
  /** In milliseconds; nothing before it has been read. */
  readSince: number | undefined
): EarningsDay[] =>
  days.filter(({ start }) => readSince === undefined || start >= readSince);

/** The last days up to today, oldest first, the ones without a payment too. */
export const lastEarningsDays = (
  days: readonly EarningsDay[],
  count: number,
  now = Date.now()
): EarningsDay[] => {
  const byStart = new Map(days.map((day) => [day.start, day]));

  return Array.from({ length: count }, (_, index) => {
    const start = startOfDay(now, count - 1 - index);

    return byStart.get(start) ?? { items: [], start, totalWei: 0n };
  });
};

export const sumEarnings = (days: readonly EarningsDay[]): bigint =>
  days.reduce((sum, { totalWei }) => sum + totalWei, 0n);
