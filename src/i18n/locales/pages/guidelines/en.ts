export interface GuidelinesPageContent {
  pageTitle: string;
  title: string;
  intro: string;
  sections: {
    safety: { heading: string; intro: string; listItems: string[] };
    nudity: {
      heading: string;
      intro: string;
      listItems: string[];
      outro: string;
    };
    spam: {
      heading: string;
      intro: string;
      listItems: string[];
      outro: string;
    };
    impersonation: {
      heading: string;
      p1: string;
      p2: string;
      suspension: { heading: string; p1: string; p2: string; bold: string };
    };
    copyright: { heading: string; text: string };
    feedback: { heading: string; beforeLink: string; contactUs: string };
  };
}

export const guidelinesPage: GuidelinesPageContent = {
  intro:
    "To protect all users on Hey and to prevent spam, we put some rules in place. Please read them carefully and remember them whenever you post something on Hey or change your account.",
  pageTitle: "Community Guidelines",
  sections: {
    copyright: {
      heading: "Copyright and Trademarks",
      text: "You are not allowed to violate any intellectual property rights, including copyright and trademark, of others."
    },
    feedback: {
      beforeLink:
        "If you have any feedback on these rules or if you have any questions, please ",
      contactUs: "contact us",
      heading: "Feedback"
    },
    impersonation: {
      heading: "Impersonation",
      p1: "You are not allowed to impersonate other people on Hey.",
      p2: 'We understand that some of you like to create Accounts with the names of popular persons as a parody. If you do something like this, please use the "About me" section on your Account to inform other users that your Account is a parody account. You must do this in a way that can be easily seen and understood by other users.',
      suspension: {
        bold: "This is a Hey-specific decision / feature and not a protocol-level decision / feature.",
        heading: "Suspension",
        p1: "Account suspension applies only to Hey and not to Lens. Decisions to suspend an account are made by the Hey team and are not automated.",
        p2: "We reserve the right to take down any account that violates these guidelines, with or without prior notice."
      }
    },
    nudity: {
      heading: "Nudity",
      intro:
        "Hey is not a place to display, share or promote any form of the following types of content:",
      listItems: ["Nudity", "Sexual content"],
      outro:
        "Please try to keep Hey family-friendly (especially considering all images, videos, audio, and links)."
    },
    safety: {
      heading: "Safety",
      intro:
        "You are not allowed to display, share, or promote any of the following:",
      listItems: [
        "Violence",
        "Abuse",
        "Harassment",
        "Hateful speech",
        "Harmful content (including self-harm and suicidal content)",
        "Illegal/unlawful content"
      ]
    },
    spam: {
      heading: "Spam",
      intro: "You are not allowed to use Hey as a platform to",
      listItems: [
        "Manipulate other users",
        "Create a large number of accounts.",
        'Share excessive amounts of content of any type ("Spam")',
        "Airdrop farming"
      ],
      outro:
        "If your account is suspended, you are not allowed to create any new accounts."
    }
  },
  title: "Community Guidelines"
};
