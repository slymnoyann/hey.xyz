export interface AuthorPayoutLeaderboardPageContent {
  pageTitle: string;
  title: string;
  sectionTitle: string;
  transactionCountNote: string;
  transactionCountNoteBeforeLink: string;
  transactionCountNoteLinkLabel: string;
  transactionCountNoteAfterLink: string;
  rank: string;
  author: string;
  topLink: string;
  topSubtitle: string;
  topTitle: string;
  totalPoints: string;
  pointsUnit: string;
  statsParticipantsLabel: string;
  statsTotalHpLabel: string;
  yourRankTitle: string;
  yourRankEmpty: string;
  signInForRank: string;
  signInLink: string;
  empty: string;
  unavailable: string;
  loadingMore: string;
  referralShareTitle: string;
  referralLinkLabel: string;
  referralCopyLink: string;
  referralCopiedLink: string;
  referralUpgradeBeforeLink: string;
  referralUpgradeLinkLabel: string;
  referralUpgradeAfterLink: string;
  userRewardsBeforeLink: string;
  userRewardsLinkLabel: string;
  userRewardsAfterLink: string;
}

export const authorPayoutLeaderboardPage: AuthorPayoutLeaderboardPageContent = {
  author: "Author",
  empty:
    "No on-chain author earnings recorded yet. Check back after the sync job runs.",
  loadingMore: "Loading more…",
  pageTitle: "HP leaderboard · Hey",
  pointsUnit: "HP",
  rank: "#",
  referralCopiedLink: "Copied",
  referralCopyLink: "Copy link",
  referralLinkLabel: "Your referral link",
  referralShareTitle: "Referral sharing",
  referralUpgradeAfterLink:
    " to share your referral link and earn +5 HP per successful referral.",
  referralUpgradeBeforeLink: "Become a ",
  referralUpgradeLinkLabel: "Premium member",
  sectionTitle: "HP leaderboard",
  signInForRank: "Log in to see your rank on the all-time leaderboard.",
  signInLink: "Log in",
  statsParticipantsLabel: "People with HP",
  statsTotalHpLabel: "Total HP distributed",
  title: "Leaderboard",
  topLink: "See the full leaderboard",
  topSubtitle: "The people earning the most HP right now",
  topTitle: "Top 3 on the leaderboard",
  totalPoints: "Total points",
  transactionCountNote:
    "Your points add up from social payment earnings (1 HP per 0.01 GHO), posts you publish through social payment (2 HP each), comments, reposts, and quotes you make through social payment (1 HP each), and successful premium referrals (+5 HP). Ultra members earn 2x HP. Rankings sort by this total. New points are added every hour and the leaderboard updates accordingly. HP points will be a determining factor in future $HEY airdrops.",
  transactionCountNoteAfterLink:
    " earnings (1 HP per 0.01 GHO), posts you publish through social payment (2 HP each), comments, reposts, and quotes you make through social payment (1 HP each), and successful premium referrals (+5 HP). Ultra members earn 2x HP. Rankings sort by this total. New points are added every hour and the leaderboard updates accordingly. HP points will be a determining factor in future $HEY airdrops.",
  transactionCountNoteBeforeLink: "Your points add up from ",
  transactionCountNoteLinkLabel: "social payment",
  unavailable:
    "The leaderboard is unavailable right now. Try again in a moment.",
  userRewardsAfterLink: " for monthly GHO prizes.",
  userRewardsBeforeLink: "Also see ",
  userRewardsLinkLabel: "Hey User Rewards",
  yourRankEmpty:
    "You are not on the leaderboard yet - no author earnings recorded.",
  yourRankTitle: "Your rank"
};
