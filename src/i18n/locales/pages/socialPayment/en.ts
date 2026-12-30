interface SocialPaymentScenarioItem {
  question: string;
  answer: string;
}

export interface SocialPaymentPageContent {
  pageTitle: string;
  title: string;
  metaDescription?: string;
  updatedAt: string;
  updatedLabel: string;
  sections: {
    intro: {
      heading: string;
      paragraph: string;
    };
    earn: {
      heading: string;
      paragraph: string;
      bullets: string[];
    };
    scenarios: {
      heading: string;
      intro: string;
      items: SocialPaymentScenarioItem[];
    };
    fees: {
      heading: string;
      example: string;
      tableIntro: string;
      note: string;
    };
    pay: {
      heading: string;
      paragraph: string;
    };
    more: {
      heading: string;
      items: {
        ownPosts: {
          beforeLink: string;
          linkLabel: string;
          afterLink: string;
        };
        wallet: {
          beforeWalletLink: string;
          walletLabel: string;
          betweenLinks: string;
          termsLabel: string;
          afterTerms: string;
        };
        changes: {
          beforeLink: string;
          linkLabel: string;
          afterLink: string;
        };
        leaderboard: {
          beforeLink: string;
          linkLabel: string;
          afterLink: string;
        };
      };
    };
  };
}

export const socialPaymentPage: SocialPaymentPageContent = {
  metaDescription:
    "On Hey, real engagement pays creators. Comments, reposts, and quotes send value to the original post author automatically.",
  pageTitle: "Hey Social Payment",
  sections: {
    earn: {
      bullets: [
        "You write the post. Others pay a small fee to comment, repost, or quote.",
        "Your share lands in your wallet when their transaction settles. No claim button, no waiting room.",
        "Replies deeper in the thread still pay you as the original post author.",
        "Likes stay free. Paid actions are what fund creators.",
        "Same rules for everyone. No follower minimums, no special tiers."
      ],
      heading: "Why creators like it",
      paragraph:
        "Good posts deserve more than likes. On Hey, when someone takes a real action on your post, part of what they pay comes to you. It is built into the app, settled on-chain, and simple enough that you can forget the plumbing and keep creating."
    },
    fees: {
      example:
        "Picture this: you publish a post, someone pays to leave a comment. Here is where their {symbol} goes (before network gas).",
      heading: "What it costs",
      note: "Everything settles in one confirmation. You do not chase payments afterward.",
      tableIntro: "Current amounts on Hey (in {symbol}, before gas):"
    },
    intro: {
      heading: "Post. Get paid when people show up.",
      paragraph:
        "Hey Social Payment turns comments, reposts, and quotes into real support for creators. A small {symbol} fee is paid by the person taking the action. Part goes to the original post author. Part supports the network. Amounts are fixed on-chain, and your wallet always shows the total before you confirm."
    },
    more: {
      heading: "Next steps",
      items: {
        changes: {
          afterLink:
            " for how Hey fits together. If a fee ever differs, trust the amount in your wallet.",
          beforeLink: "Fees can change with updates. Read ",
          linkLabel: "How Hey works"
        },
        leaderboard: {
          afterLink: " to see who is earning most this period.",
          beforeLink: "Browse the ",
          linkLabel: "creator awards leaderboard"
        },
        ownPosts: {
          afterLink: ".",
          beforeLink: "New here? Start with ",
          linkLabel: "How Hey works"
        },
        wallet: {
          afterTerms: ".",
          beforeWalletLink: "Check your balance in ",
          betweenLinks: ". Legal details live in ",
          termsLabel: "Terms & Conditions",
          walletLabel: "Account wallet"
        }
      }
    },
    pay: {
      heading: "When you engage with others",
      paragraph:
        "Commenting, reposting, or quoting opens a short wallet confirmation after you publish. That fee is how you support the creator whose post you are building on. Network gas is separate. If you interact with your own original post, you still pay the fee, but the author share goes to the treasury so you cannot inflate your own earnings."
    },
    scenarios: {
      heading: "How it feels day to day",
      intro: "A few everyday moments. No jargon, just what happens.",
      items: [
        {
          answer:
            "They confirm a small fee. Your share arrives automatically. You keep creating; the payment takes care of itself.",
          question: "Someone comments on your post."
        },
        {
          answer:
            "You still get paid. Nested replies support the original post author (you), not only the last person who spoke.",
          question: "The conversation keeps going under your post."
        },
        {
          answer:
            "Quotes and reposts work the same idea: they paid to amplify your post, and your author share follows.",
          question: "Someone quotes or reposts you."
        },
        {
          answer:
            "You pay a small fee to support their original post. If you reply under a comment, that share still goes to the person who started the thread, not the commenter in the middle.",
          question: "You join someone else’s post."
        },
        {
          answer:
            "You can. The fee still applies, but the author share goes to the treasury. Honest engagement, no self-boost tricks.",
          question: "You comment on your own post."
        },
        {
          answer:
            "Publishing a new post also uses Social Payment so the fee setup stays attached. On new posts, today’s schedule sends the full amount to the protocol treasury. See the table below.",
          question: "You publish something new."
        }
      ]
    }
  },
  title: "Hey Social Payment",
  updatedAt: "August 30, 2026",
  updatedLabel: "Updated"
};
