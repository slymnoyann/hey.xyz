export interface SocialPaymentLeaderboardPageContent {
  pageTitle: string;
  title: string;
  heroTitle: string;
  monthTabJuly: string;
  monthTabAugust: string;
  subtitleJuly: string;
  subtitleAugust: string;
  julyTipsSentNote: string;
  premiumCta: {
    afterLink: string;
    beforeLink: string;
    linkLabel: string;
  };
  transactionCountNote: string;
  transactionCountExample: string;
  manualReviewNote: string;
  rank: string;
  author: string;
  rewardGho: string;
  payoutCount: string;
  sources: string;
  hubChip: string;
  ruleChip: string;
  empty: string;
  unavailable: string;
  backLink: string;
}

export const socialPaymentLeaderboardPage: SocialPaymentLeaderboardPageContent =
  {
    author: "Author",
    backLink: "Social Payment",
    empty:
      "No active premium author payouts in this period yet. Check back after the on-chain sync runs.",
    heroTitle: "Hey Creator Awards",
    hubChip: "Action Hub",
    julyTipsSentNote: "July content creator awards have been sent as tips.",
    manualReviewNote:
      "The Hey team will perform a final manual review to guard against manipulation.",
    monthTabAugust: "August",
    monthTabJuly: "July",
    pageTitle: "Creator awards • Hey",
    payoutCount: "Transactions",
    premiumCta: {
      afterLink: ".",
      beforeLink: "To get a premium membership, visit the ",
      linkLabel: "Premium page"
    },
    rank: "#",
    rewardGho: "Reward (GHO)",
    ruleChip: "Post Rule",
    sources: "Sources",
    subtitleAugust:
      "Among active Basic, Pro, and Ultra members who earned on-chain Social Payment author shares from 1 August through 31 August 2026 (UTC), the top 20 authors on the leaderboard will receive rewards.",
    subtitleJuly:
      "Among active Basic, Pro, and Ultra members who earned on-chain Social Payment author shares from 1 July through 31 July 2026 (UTC), the top 20 authors on the leaderboard will receive rewards.",
    title: "Creator awards",
    transactionCountExample:
      "Example: a comment, repost, or quote on your root post (including replies deeper in the thread).",
    transactionCountNote:
      "Transaction count is author share in 0.01 GHO units (7.52 GHO = 752). Ranking follows that total. Self-interactions on your own root post send the author share to the treasury and do not count toward your earnings.",
    unavailable:
      "The leaderboard is unavailable right now. Try again in a moment."
  };
