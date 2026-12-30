export interface ReferralSettingsPageContent {
  pageTitle: string;
  title: string;
  description: string;
  linkLabel: string;
  copyLink: string;
  copiedLink: string;
  rewardNote: string;
  upgradePrompt: {
    beforeLink: string;
    linkLabel: string;
    afterLink: string;
  };
}

export const referralSettingsPage: ReferralSettingsPageContent = {
  copiedLink: "Copied",
  copyLink: "Copy link",
  description:
    "Share your referral link with new users. When they complete their first paid comment, repost, or quote on Hey, you earn 5 HP.",
  linkLabel: "Your referral link",
  pageTitle: "Referral program • Hey",
  rewardNote: "Available to active Basic, Pro, and Ultra members.",
  title: "Referral program",
  upgradePrompt: {
    afterLink: " to unlock your referral link and start earning Hey Points.",
    beforeLink: "Referral links are available to active Premium members. ",
    linkLabel: "Subscribe on Premium"
  }
};
