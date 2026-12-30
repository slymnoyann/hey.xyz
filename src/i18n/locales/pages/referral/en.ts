export interface ReferralPageContent {
  pageTitle: string;
  title: string;
  updatedAt: string;
  updatedLabel: string;
  sections: {
    intro: {
      heading: string;
      paragraph: string;
    };
    howItWorks: {
      heading: string;
      bullets: string[];
    };
    rewards: {
      heading: string;
      paragraph: string;
    };
    eligibility: {
      heading: string;
      paragraph: string;
    };
    more: {
      heading: string;
      settings: {
        beforeLink: string;
        linkLabel: string;
        afterLink: string;
      };
      leaderboard: {
        beforeLink: string;
        linkLabel: string;
        afterLink: string;
      };
      socialPayment: {
        beforeLink: string;
        linkLabel: string;
        afterLink: string;
      };
    };
  };
}

export const referralPage: ReferralPageContent = {
  pageTitle: "Referral program • Hey",
  sections: {
    eligibility: {
      heading: "Who can participate",
      paragraph:
        "Active Basic, Pro, and Ultra members can generate referral links and earn referral HP. Your link uses your Hey username and looks like hey.xyz/?ref=yourname."
    },
    howItWorks: {
      bullets: [
        "Share your personal referral link with someone new to Hey.",
        "They sign up through Hey and complete onboarding.",
        "When they make their first paid comment, repost, or quote, you receive 5 HP (Hey Points).",
        "Each referred user can trigger this reward once. Self-referrals are not allowed."
      ],
      heading: "How it works"
    },
    intro: {
      heading: "Invite friends, earn Hey Points",
      paragraph:
        "The Hey referral program rewards active Premium members when new users join through their link and take their first paid social action on the platform."
    },
    more: {
      heading: "Learn more",
      leaderboard: {
        afterLink: " for all-time rankings that include referral HP.",
        beforeLink: "See the ",
        linkLabel: "leaderboard"
      },
      settings: {
        afterLink: " to copy your personal link.",
        beforeLink: "Go to ",
        linkLabel: "Settings → Referral program"
      },
      socialPayment: {
        afterLink: " page to learn how paid actions work.",
        beforeLink: "Read the ",
        linkLabel: "Social payment"
      }
    },
    rewards: {
      heading: "What you earn",
      paragraph:
        "Referral HP is added to your all-time Hey Point total on the leaderboard. It does not change on-chain GHO earnings shown on your profile. Monthly creator awards are a separate ranking."
    }
  },
  title: "Referral program",
  updatedAt: "June 20, 2026",
  updatedLabel: "Updated"
};
