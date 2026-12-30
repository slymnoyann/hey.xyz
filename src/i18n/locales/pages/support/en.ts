export interface SupportPageContent {
  pageTitle: string;
  title: string;
  cardTitle: string;
  emailIntro: string;
  supportEmail: string;
  links: {
    howItWorks: string;
    guidelines: string;
    terms: string;
    privacy: string;
    lensPrivacy: string;
    copyright: string;
  };
  legalBefore: string;
  legalEmail: string;
}

export const supportPage: SupportPageContent = {
  cardTitle: "Support",
  emailIntro:
    "For assistance, please email us at {email} with a detailed description of your issue and how we can assist you.",
  legalBefore: "Send any legal requests to ",
  legalEmail: "legal@hey.xyz",
  links: {
    copyright: "Copyright Policy",
    guidelines: "Community Guidelines",
    howItWorks: "How Hey works",
    lensPrivacy: "Lens Privacy Policy",
    privacy: "Hey Privacy Policy",
    terms: "Terms of Service"
  },
  pageTitle: "Support",
  supportEmail: "support@hey.xyz",
  title: "Support"
};
