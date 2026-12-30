const LEADERBOARD_JULY_REWARD_BY_RANK: Record<number, number> = {
  1: 100,
  2: 70,
  3: 60,
  4: 54,
  5: 50,
  6: 47,
  7: 44,
  8: 43,
  9: 42,
  10: 40,
  11: 37,
  12: 34,
  13: 31,
  14: 28,
  15: 25,
  16: 22,
  17: 19,
  18: 16,
  19: 13,
  20: 10
};

export const getLeaderboardJulyRewardGho = (rank: number): number =>
  LEADERBOARD_JULY_REWARD_BY_RANK[rank] ?? 0;
