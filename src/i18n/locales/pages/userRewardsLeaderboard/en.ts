import type { UserRewardsMonth } from "@/data/userRewardsMonths";

export interface UserRewardsLeaderboardMonthContent {
  hpNote: string;
  label: string;
  subtitle: string;
}

export interface UserRewardsLeaderboardPageContent {
  pageTitle: string;
  title: string;
  heroTitle: string;
  premiumCta: {
    afterLink: string;
    beforeLink: string;
    linkLabel: string;
  };
  hpExample: string;
  manualReviewNote: string;
  rank: string;
  author: string;
  totalPoints: string;
  pointsUnit: string;
  rewardGho: string;
  unavailable: string;
  backLink: string;
  months: Record<UserRewardsMonth, UserRewardsLeaderboardMonthContent>;
}

export const userRewardsLeaderboardPage: UserRewardsLeaderboardPageContent = {
  author: "User",
  backLink: "HP leaderboard",
  heroTitle: "Hey User Rewards",
  hpExample:
    "Example: social-payment earnings on your posts, plus comments, reposts, and quotes you make, plus Ultra referral bonuses.",
  manualReviewNote:
    "The Hey team will perform a final manual review to guard against manipulation.",
  months: {
    december: {
      hpNote:
        "Ranking uses all HP earned from 1 December through 31 December 2026 (UTC): 1 HP per 0.01 GHO author share, 2 HP per social-payment post, 1 HP per comment/repost/quote, and +5 HP per successful premium referral. Ultra members earn 2x HP. The top 10 receive GHO rewards.",
      label: "December",
      subtitle:
        "Among active Basic, Pro, and Ultra members, the top 10 users by all HP earned from 1 December through 31 December 2026 (UTC) receive GHO rewards."
    },
    january: {
      hpNote:
        "Ranking uses all HP earned from 1 January through 31 January 2027 (UTC): 1 HP per 0.01 GHO author share, 2 HP per social-payment post, 1 HP per comment/repost/quote, and +5 HP per successful premium referral. Ultra members earn 2x HP. The top 10 receive GHO rewards.",
      label: "January",
      subtitle:
        "Among active Basic, Pro, and Ultra members, the top 10 users by all HP earned from 1 January through 31 January 2027 (UTC) receive GHO rewards."
    },
    november: {
      hpNote:
        "Ranking uses all HP earned from 1 November through 30 November 2026 (UTC): 1 HP per 0.01 GHO author share, 2 HP per social-payment post, 1 HP per comment/repost/quote, and +5 HP per successful premium referral. Ultra members earn 2x HP. The top 10 receive GHO rewards.",
      label: "November",
      subtitle:
        "Among active Basic, Pro, and Ultra members, the top 10 users by all HP earned from 1 November through 30 November 2026 (UTC) receive GHO rewards."
    },
    october: {
      hpNote:
        "Ranking uses all HP earned from 1 October through 31 October 2026 (UTC): 1 HP per 0.01 GHO author share, 2 HP per social-payment post, 1 HP per comment/repost/quote, and +5 HP per successful premium referral. Ultra members earn 2x HP. The top 10 receive GHO rewards.",
      label: "October",
      subtitle:
        "Among active Basic, Pro, and Ultra members, the top 10 users by all HP earned from 1 October through 31 October 2026 (UTC) receive GHO rewards."
    },
    september: {
      hpNote:
        "Ranking uses all HP earned from 1 September through 30 September 2026 (UTC): 1 HP per 0.01 GHO author share, 2 HP per social-payment post, 1 HP per comment/repost/quote, and +5 HP per successful premium referral. Ultra members earn 2x HP. The top 10 receive GHO rewards.",
      label: "September",
      subtitle:
        "Among active Basic, Pro, and Ultra members, the top 10 users by all HP earned from 1 September through 30 September 2026 (UTC) receive GHO rewards."
    }
  },
  pageTitle: "Hey User Rewards • Hey",
  pointsUnit: "HP",
  premiumCta: {
    afterLink: ".",
    beforeLink: "To get a premium membership, visit the ",
    linkLabel: "Premium page"
  },
  rank: "#",
  rewardGho: "Reward (GHO)",
  title: "Hey User Rewards",
  totalPoints: "HP",
  unavailable:
    "The leaderboard is unavailable right now. Try again in a moment."
};
