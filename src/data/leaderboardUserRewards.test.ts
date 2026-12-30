import { describe, expect, it } from "vitest";
import {
  getLeaderboardUserRewardGho,
  getLeaderboardUserRewardTotalGho,
  LEADERBOARD_USER_REWARD_DECEMBER_TOTAL_GHO,
  LEADERBOARD_USER_REWARD_TOTAL_GHO,
  LEADERBOARD_USER_REWARDS_TOP_N
} from "@/data/leaderboardUserRewards";

describe("leaderboardUserRewards", () => {
  it("pays the top 10 and sums to 210 GHO for September through November", () => {
    expect(LEADERBOARD_USER_REWARDS_TOP_N).toBe(10);
    expect(LEADERBOARD_USER_REWARD_TOTAL_GHO).toBe(210);
    expect(getLeaderboardUserRewardTotalGho("november")).toBe(210);
    expect(
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((rank) =>
        getLeaderboardUserRewardGho(rank, "november")
      )
    ).toEqual([50, 35, 25, 20, 17, 16, 14, 12, 11, 10]);
    expect(getLeaderboardUserRewardGho(11, "november")).toBe(0);
  });

  it("pays the top 10 and sums to 300 GHO for December", () => {
    const decemberPayouts = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((rank) =>
      getLeaderboardUserRewardGho(rank, "december")
    );

    expect(LEADERBOARD_USER_REWARD_DECEMBER_TOTAL_GHO).toBe(300);
    expect(getLeaderboardUserRewardTotalGho("december")).toBe(300);
    expect(decemberPayouts).toEqual([85, 60, 40, 28, 20, 17, 14, 13, 12, 11]);
    expect(decemberPayouts.reduce((sum, reward) => sum + reward, 0)).toBe(300);
    expect(getLeaderboardUserRewardGho(11, "december")).toBe(0);
  });
});
