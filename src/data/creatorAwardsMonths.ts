import { getLeaderboardAugustRewardGho } from "@/data/leaderboardAugustRewards";
import { getLeaderboardJulyRewardGho } from "@/data/leaderboardJulyRewards";

const CREATOR_AWARDS_MONTHS = ["july", "august"] as const;

export type CreatorAwardsMonth = (typeof CREATOR_AWARDS_MONTHS)[number];

export const isCreatorAwardsMonth = (
  value: string
): value is CreatorAwardsMonth =>
  CREATOR_AWARDS_MONTHS.includes(value as CreatorAwardsMonth);

/** Default tab: August from 1 Aug 2026 UTC, otherwise July. */
export const getDefaultCreatorAwardsMonth = (): CreatorAwardsMonth => {
  if (Date.now() >= Date.UTC(2026, 7, 1)) {
    return "august";
  }

  return "july";
};

export const getCreatorAwardsRewardGho = (
  month: CreatorAwardsMonth,
  rank: number
): number => {
  if (month === "august") {
    return getLeaderboardAugustRewardGho(rank);
  }

  return getLeaderboardJulyRewardGho(rank);
};
