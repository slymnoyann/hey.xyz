const LEADERBOARD_AUGUST_REWARD_BY_RANK: Record<number, number> = {
  1: 80,
  2: 65,
  3: 55,
  4: 45,
  5: 38,
  6: 32,
  7: 27,
  8: 23,
  9: 20,
  10: 18,
  11: 16,
  12: 14,
  13: 12,
  14: 10,
  15: 9,
  16: 8,
  17: 7,
  18: 6,
  19: 5,
  20: 5
};

export const getLeaderboardAugustRewardGho = (rank: number): number =>
  LEADERBOARD_AUGUST_REWARD_BY_RANK[rank] ?? 0;
