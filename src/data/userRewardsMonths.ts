const regularPrizes = [50, 35, 25, 20, 17, 16, 14, 12, 11, 10] as const;
const expandedPrizes = [85, 60, 40, 28, 20, 17, 14, 13, 12, 11] as const;

const period = (
  key: string,
  year: number,
  month: number,
  prizes: readonly number[],
  dailyClaims = false
) => ({
  dailyClaims,
  end: Date.UTC(year, month, 1),
  prizes,
  start: Date.UTC(year, month - 1, 1),
  table: `leaderboard_${key}_hp`,
  tiers: ["Basic", "Pro", "Ultra"] as const
});

export const rewardsPeriods = {
  december: period("december", 2026, 12, expandedPrizes, true),
  january: period("january", 2027, 1, expandedPrizes, true),
  november: period("november", 2026, 11, regularPrizes),
  october: period("october", 2026, 10, regularPrizes),
  september: period("september", 2026, 9, regularPrizes)
};
export type UserRewardsMonth = keyof typeof rewardsPeriods;
const months = (Object.keys(rewardsPeriods) as UserRewardsMonth[]).sort(
  (a, b) => rewardsPeriods[a].start - rewardsPeriods[b].start
);
export const getUserRewardsMonths = (): readonly UserRewardsMonth[] => months;
export const isUserRewardsMonth = (value: string): value is UserRewardsMonth =>
  Object.hasOwn(rewardsPeriods, value);
export const getUserRewardsMonthStartUtc = (month: UserRewardsMonth) =>
  rewardsPeriods[month].start;
export const getUserRewardsMonthDate = (month: UserRewardsMonth) =>
  new Date(getUserRewardsMonthStartUtc(month));
export const isRewardsPeriodFinished = (
  month: UserRewardsMonth,
  now = Date.now()
) => now >= rewardsPeriods[month].end;
export const getDefaultUserRewardsMonth = (
  now = Date.now()
): UserRewardsMonth =>
  months.reduce(
    (latest, key) => (getUserRewardsMonthStartUtc(key) <= now ? key : latest),
    months[0]
  );
export const USER_REWARDS_TABLE_BY_MONTH = Object.fromEntries(
  months.map((key) => [key, rewardsPeriods[key].table])
) as Record<UserRewardsMonth, string>;
export const formatRewardsWindow = (
  month: UserRewardsMonth,
  locale: string
) => {
  const { start, end } = rewardsPeriods[month];
  const dates = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
    year: "numeric"
  });
  return `${dates.formatRange(new Date(start), new Date(end - 1))} UTC`;
};
