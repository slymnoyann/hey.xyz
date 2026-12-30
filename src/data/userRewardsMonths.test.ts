import { afterEach, describe, expect, it, vi } from "vitest";
import { getLeaderboardUserRewardTotalGho } from "@/data/leaderboardUserRewards";
import {
  getDefaultUserRewardsMonth,
  getUserRewardsMonths,
  isUserRewardsMonth,
  rewardsPeriods,
  USER_REWARDS_TABLE_BY_MONTH
} from "@/data/userRewardsMonths";

describe("userRewardsMonths", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("recognises every month and rejects anything else", () => {
    expect(isUserRewardsMonth("september")).toBe(true);
    expect(isUserRewardsMonth("october")).toBe(true);
    expect(isUserRewardsMonth("november")).toBe(true);
    expect(isUserRewardsMonth("december")).toBe(true);
    expect(isUserRewardsMonth("january")).toBe(true);
    expect(isUserRewardsMonth("february")).toBe(false);
    expect(isUserRewardsMonth("")).toBe(false);
  });

  it("lists months in program order", () => {
    expect(getUserRewardsMonths()).toEqual([
      "september",
      "october",
      "november",
      "december",
      "january"
    ]);
  });

  it("reads each month from its own table", () => {
    expect(USER_REWARDS_TABLE_BY_MONTH.september).toBe(
      "leaderboard_september_hp"
    );
    expect(USER_REWARDS_TABLE_BY_MONTH.october).toBe("leaderboard_october_hp");
    expect(USER_REWARDS_TABLE_BY_MONTH.november).toBe(
      "leaderboard_november_hp"
    );
    expect(USER_REWARDS_TABLE_BY_MONTH.december).toBe(
      "leaderboard_december_hp"
    );
    expect(USER_REWARDS_TABLE_BY_MONTH.january).toBe("leaderboard_january_hp");
  });

  it("runs January exactly like December, a month later", () => {
    const { december, january } = rewardsPeriods;

    expect(january.prizes).toEqual(december.prizes);
    expect(january.tiers).toEqual(december.tiers);
    expect(january.dailyClaims).toBe(december.dailyClaims);
    expect(january.start).toBe(december.end);
    expect(january.end).toBe(Date.UTC(2027, 1, 1));
    expect(getLeaderboardUserRewardTotalGho("january")).toBe(300);
  });

  it("defaults to September until 1 October 2026 UTC", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-09-30T23:59:59.000Z"));

    expect(getDefaultUserRewardsMonth()).toBe("september");
  });

  it("defaults to October from 1 October 2026 UTC", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-01T00:00:00.000Z"));

    expect(getDefaultUserRewardsMonth()).toBe("october");
  });

  it("keeps October through the last second before 1 November UTC", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-31T23:59:59.000Z"));

    expect(getDefaultUserRewardsMonth()).toBe("october");
  });

  it("defaults to November from 1 November 2026 UTC", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-01T00:00:00.000Z"));

    expect(getDefaultUserRewardsMonth()).toBe("november");
  });

  it("keeps November through the last second before 1 December UTC", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-30T23:59:59.000Z"));

    expect(getDefaultUserRewardsMonth()).toBe("november");
  });

  it("defaults to December from 1 December 2026 UTC", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-01T00:00:00.000Z"));

    expect(getDefaultUserRewardsMonth()).toBe("december");
  });

  it("keeps December through the last second before 1 January UTC", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-31T23:59:59.000Z"));

    expect(getDefaultUserRewardsMonth()).toBe("december");
  });

  it("defaults to January from 1 January 2027 UTC", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-01-01T00:00:00.000Z"));

    expect(getDefaultUserRewardsMonth()).toBe("january");
  });
});

import { getLocalizedMonthName } from "@/helpers/getLocalizedMonthName";
import {
  formatRewardsWindow,
  isRewardsPeriodFinished
} from "./userRewardsMonths";

it("uses UTC for the entire final month and archives it in January", () => {
  expect(getLocalizedMonthName("en", new Date("2026-12-01T00:00:00Z"))).toBe(
    "December"
  );
  expect(formatRewardsWindow("december", "en")).toContain("December");
  expect(isRewardsPeriodFinished("december", Date.UTC(2027, 0, 1) - 1)).toBe(
    false
  );
  expect(isRewardsPeriodFinished("december", Date.UTC(2027, 0, 1))).toBe(true);
});
