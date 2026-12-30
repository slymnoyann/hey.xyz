export interface PrivacyPageContent {
  pageTitle: string;
  title: string;
  metaDescription?: string;
  updatedAt: string;
  updatedLabel: string;
  termsConditions: string;
  links: {
    allAboutDnt: string;
    gaOptOut: string;
    googleAnalyticsInfo: string;
    googlePrivacy: string;
  };
  sections: {
    analytics: {
      heading: string;
      googleBold: string;
      p1BeforeGoogle: string;
      p1AfterGoogle: string;
      p2AfterAnalyticsLink: string;
      p2BeforeAnalyticsLink: string;
      p2BeforeGooglePrivacy: string;
      p2Middle: string;
      p3: string;
    };
    children: { heading: string; paragraph: string };
    changesToPolicy: { heading: string; paragraph: string };
    contact: { email: string; heading: string; text: string };
    dataSecurity: { heading: string; paragraph: string };
    informationCollection: {
      heading: string;
      intro: string;
      providedInfo: string;
      trackingItems: { bold: string; text: string }[];
      optionalInfo: string;
      trackingIntro: string;
    };
    overview: {
      afterTerms: string;
      beforeTerms: string;
      heading: string;
      p2: string;
      p3: string;
    };
    rightsAndChoices: {
      cookiesAnalytics: {
        afterOptOutLink: string;
        beforeOptOutLink: string;
        bold: string;
        text: string;
      };
      doNotTrack: {
        afterDntLink: string;
        beforeDntLink: string;
        bold: string;
        text: string;
      };
      heading: string;
      intro: string;
    };
    thirdParties: { heading: string; paragraph: string };
    useOfInformation: { heading: string; paragraph: string };
  };
}

export const privacyPage: PrivacyPageContent = {
  links: {
    allAboutDnt: "https://allaboutdnt.com",
    gaOptOut: "https://tools.google.com/dlpage/gaoptout",
    googleAnalyticsInfo: "https://support.google.com/analytics/answer/6004245",
    googlePrivacy: "https://policies.google.com/privacy"
  },
  metaDescription:
    "Hey Privacy Policy explains how we handle analytics, wallet interactions, and your data on our decentralized social platform.",
  pageTitle: "Privacy Policy",
  sections: {
    analytics: {
      googleBold: "Google Analytics",
      heading: "5. Analytics",
      p1AfterGoogle:
        ", a web analytics service provided by Google LLC (“Google”), to measure traffic, usage, and trends, and to improve the Site. Google Analytics uses cookies and similar technologies to collect information such as how often users visit the Site, which pages they visit, and what other sites they used prior to visiting the Site. We may also send custom events to Google Analytics when you interact with features of the Site (for example, to understand which parts of the product are used). That information is aggregated or otherwise processed by Google in accordance with Google’s policies, not ours.",
      p1BeforeGoogle: "We use ",
      p2AfterAnalyticsLink:
        ". Google may process information on servers located in the United States or other countries.",
      p2BeforeAnalyticsLink: "",
      p2BeforeGooglePrivacy:
        "For more on how Google collects and processes data, see Google’s Privacy Policy at",
      p2Middle: "and Google’s information on Google Analytics at",
      p3: "We may add or replace analytics tools from time to time. If we do, we will update this Privacy Policy accordingly. Each provider’s privacy policy governs its data practices, so review those policies before using the Site."
    },
    changesToPolicy: {
      heading: "9. Changes to Policy",
      paragraph:
        "We reserve the right to revise and reissue this Privacy Policy at any time. Any changes will be effective immediately upon our posting of the revised Privacy Policy. For the avoidance of doubt, your continued use of the Site indicates your consent to the revised Privacy Policy then posted."
    },
    children: {
      heading: "8. Children",
      paragraph:
        "The Site is intended for general audiences and is not directed at children. To use the Site, you must legally be able to enter into the Agreement. We do not knowingly collect personal information from children."
    },
    contact: {
      email: "support@hey.xyz",
      heading: "10. Contact",
      text: "If you have any questions or comments about this Privacy Policy, our data practices, or our compliance with applicable law, please contact us at"
    },
    dataSecurity: {
      heading: "7. Data Security",
      paragraph:
        "We implement and maintain reasonable administrative, physical, and technical security safeguards to help protect information about you from loss, theft, misuse, unauthorised access, disclosure, alteration, and destruction. Nevertheless, transmission via the internet is not completely secure and we cannot guarantee the security of information about you."
    },
    informationCollection: {
      heading: "2. Information Collection",
      intro:
        "We may collect the following information about you when you use the Site:",
      optionalInfo:
        "You may choose to voluntarily provide other information to us that we have not solicited from you, and, in such instances, you are solely responsible for such information.",
      providedInfo:
        "Information you provide such as feedback, questions, and issue reports.",
      trackingIntro:
        "We may use tracking technologies to automatically collect information including the following:",
      trackingItems: [
        {
          bold: "Log Files",
          text: ", to record events or errors that occur when using our Site."
        },
        {
          bold: "Cookies and similar technologies",
          text: ", including those used for essential Site functionality and for analytics as described in the Analytics section below."
        },
        {
          bold: "Public Information",
          text: ", data from activity that is publicly visible and/or accessible on blockchains. This may include blockchain addresses and information regarding the NFTs in wallets."
        }
      ]
    },
    overview: {
      afterTerms:
        "and any other written agreements for using the Site. And you agree to our collection and use of any personal data (as described here) as well as the features of public/permissionless blockchain technology.",
      beforeTerms:
        "By accessing the Site, you agree to not only this Privacy Policy, but also to our",
      heading: "1. Overview",
      p2: 'This Privacy Policy (the "Privacy Policy") provides a comprehensive description of how Hey ("we," "our," or "us") collects, uses, and shares information about you in connection with the website at "hey.xyz", as well as your rights and choices regarding such information.',
      p3: "By accessing or using the Site, you accept and assume certain inherent features related to engaging in recording the data on the blockchain. Interactions with the Lens rely on smart contracts stored on a publicly available blockchain, cryptographic tokens generated by the smart contracts, and other nascent software, applications and systems that interact with blockchain-based networks. One of the defining features of blockchain technology is that its entries are immutable, which means, as a technical matter, they generally cannot be deleted or modified by anyone. If you are not comfortable assuming the inherently immutable and public nature of all entries on the blockchain, you should not engage with our Site."
    },
    rightsAndChoices: {
      cookiesAnalytics: {
        afterOptOutLink: ".",
        beforeOptOutLink: "",
        bold: "Cookies and analytics",
        text: ". We use cookies and similar technologies that are necessary to operate the Site, as well as those used by Google Analytics as described above. You can control cookies through your browser settings (disabling cookies may affect Site functionality). You can learn about Google’s analytics opt-out options via"
      },
      doNotTrack: {
        afterDntLink: ".",
        beforeDntLink: "",
        bold: "Do Not Track",
        text: '. Your browser settings may allow you to automatically transmit a "Do Not Track" signal to the online services you visit. Note, however, there is no industry consensus as to what Site and app operators should do with regard to these signals. Accordingly, unless and until the law is interpreted to require us to do so, we do not monitor or take action with respect to "Do Not Track" signals. For more information on "Do Not Track," visit'
      },
      heading: "6. Your Rights and Choices",
      intro:
        "Depending on where you live, you may have rights regarding personal data. In addition, you can make certain choices through your browser or device:"
    },
    thirdParties: {
      heading: "4. Third-Parties",
      paragraph:
        "This Privacy Policy does not apply to websites, apps, products, or services that we do not own or control. For example, your interactions with EVM wallet are governed by the applicable privacy policies of that particular wallet."
    },
    useOfInformation: {
      heading: "3. Use of Information",
      paragraph:
        "We may need to use it to operate and manage the Services on this Site (or other places), provide you support, ensure we comply with laws and regulation, and enforce the security of the Site or make other improvements - including understanding how the Site is used through analytics as described below."
    }
  },
  termsConditions: "Terms & Conditions",
  title: "Privacy Policy",
  updatedAt: "May 15, 2026",
  updatedLabel: "Updated"
};
