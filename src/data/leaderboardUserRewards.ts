import {
  rewardsPeriods,
  type UserRewardsMonth
} from "@/data/userRewardsMonths";
export const LEADERBOARD_USER_REWARDS_TOP_N =
  rewardsPeriods.september.prizes.length;
export const getLeaderboardUserRewardGho = (
  rank: number,
  month: UserRewardsMonth = "september"
): number => rewardsPeriods[month].prizes[rank - 1] ?? 0;
export const getLeaderboardUserRewardTotalGho = (
  month: UserRewardsMonth = "september"
): number =>
  rewardsPeriods[month].prizes.reduce<number>(
    (total, prize) => total + prize,
    0
  );
export const LEADERBOARD_USER_REWARD_TOTAL_GHO =
  getLeaderboardUserRewardTotalGho();
export const LEADERBOARD_USER_REWARD_DECEMBER_TOTAL_GHO =
  getLeaderboardUserRewardTotalGho("december");
