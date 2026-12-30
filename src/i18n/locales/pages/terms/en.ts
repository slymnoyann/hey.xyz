export interface TermsPageContent {
  pageTitle: string;
  metaDescription?: string;
  privacyPolicy: string;
  supportCenter: string;
  title: string;
  updatedAt: string;
  updatedLabel: string;
  sections: {
    accuracy: { heading: string; paragraphs: string[] };
    assumptionOfRisk: { heading: string; paragraphs: string[] };
    contact: { email: string; heading: string; text: string };
    disclaimer: { heading: string; paragraphs: string[] };
    generalConditions: { heading: string; paragraphs: string[] };
    modification: { heading: string; paragraphs: string[] };
    overview: { heading: string; paragraphs: string[] };
    personalInfo: { beforeLink: string; heading: string };
    prohibited: {
      heading: string;
      intro: string;
      listItems: string[];
      paragraphs: string[];
    };
    refund: {
      heading: string;
      p1Bold: string;
      p1Text: string;
      p2Before: string;
      p2Bold: string;
      p3: string;
    };
    services: {
      heading: string;
      listItems: string[];
      paragraphs: string[];
      walletBold: string;
    };
    termination: { heading: string; paragraphs: string[] };
    thirdParty: { heading: string; paragraphs: string[] };
  };
}

export const termsPage: TermsPageContent = {
  metaDescription:
    "Read the Terms & Conditions for using Hey, a decentralized social media platform on Lens.",
  pageTitle: "Terms & Conditions",
  privacyPolicy: "Privacy Policy",
  sections: {
    accuracy: {
      heading: "4. Accuracy, Completeness and Timeliness of information",
      paragraphs: [
        "We are not responsible for mistakes or inaccuracies in content published on this Site. Accounts are fully responsible for their actions on the Site.",
        "As a Site, we offer information about the content and interaction on content published by the users on the Lens Protocol."
      ]
    },
    assumptionOfRisk: {
      heading: "9. Assumption of Risk",
      paragraphs: [
        "You assume the risks of using the Site (including the risks related to smart contracts). You are responsible for your wallet. We may restrict your access to the Site for any reason, including, but not limited, compliance with sanctions regulations."
      ]
    },
    contact: {
      email: "support@hey.xyz",
      heading: "13. Contact Information",
      text: "Questions about the Terms should be sent to us at"
    },
    disclaimer: {
      heading: "11. Disclaimer of Warranties",
      paragraphs: [
        "The Site is provided to you completely as it is, and could function differently than you expect. You agree to accept the Site as is. You expressly agree that your use of, or inability to use, the Site is at your sole risk. Our liability shall be limited entirely or to the maximum extent permitted by law."
      ]
    },
    generalConditions: {
      heading: "2. General Conditions",
      paragraphs: [
        "You may not use our Site for any illegal or unauthorised purpose nor may you, in the use of the Service, violate any laws in your jurisdiction (including but not limited to copyright laws). We reserve the right to refuse service to anyone for any reason at any time. We may stop (permanently or temporarily) providing the Services or any features of the Site to you or to users generally."
      ]
    },
    modification: {
      heading: "5. Modification of Services",
      paragraphs: [
        "We reserve the right to modify or discontinue the Site (or any part of it) without notice. We shall not be liable to you or any third-party for any modification, information change, suspension or discontinuance of the Site."
      ]
    },
    overview: {
      heading: "1. Overview",
      paragraphs: [
        "The Site provides information about user-generated content and interactions on the Lens Protocol.",
        "By visiting the Site, you agree to be bound by the following terms and conditions (“Terms”), including those additional terms and conditions and policies referenced herein and/or available by hyperlink (collectively, the “Agreement”). The Agreement applies to all users of the Site, including without limitation users who are browsers, builders, and/or contributors of content.",
        "Please read these Terms carefully before accessing or using the Site. If you do not agree to all the terms of the Agreement, then you should not access the Site; however, by accessing the Site, you consent to the Agreement.",
        "Any new features or tools which are added to the Site are also subject to the Terms. You can review the most current version of the Terms at any time on this page. We reserve the right to update, change or replace any part of these Terms by posting updates and/or changes to our Site. It is your responsibility to check this page periodically for changes. Your continued use of or access to the Site following the posting of any changes constitutes acceptance of those changes."
      ]
    },
    personalInfo: {
      beforeLink:
        "Your submission of personal information through the Site is governed by our",
      heading: "7. Personal Information"
    },
    prohibited: {
      heading: "8. Prohibited Usage",
      intro: "You are prohibited from using the Site,",
      listItems: [
        "for any unlawful purpose and to solicit others to perform or participate in any unlawful acts;",
        "to violate any international, federal, provincial or state regulations, rules, laws, or local ordinances;",
        "to infringe upon or violate our intellectual property rights or the intellectual property rights of others;",
        "to harass, abuse, insult, harm, defame, slander, disparage, intimidate, or discriminate based on gender, sexual orientation, religion, ethnicity, race, age, national origin, or disability;",
        "to submit false or misleading information or to upload or transmit viruses or any other type of malicious code that will or may be used in any way that will affect the functionality or operation of the Site or of any related website, other websites, or the Internet;",
        "to collect or track the personal information of others to spam, phish, pretext, crawl, or scrape;",
        "for any obscene or immoral purpose or to interfere with or circumvent the security features of the Site or any related website, other websites, or the Internet. We reserve the right to terminate your use of the Site or any related website for violating any of the prohibited uses."
      ],
      paragraphs: [
        "You are not allowed to use the Site for anything illegal, infringing the intellectual property rights of other people, harassment or otherwise abusive behaviour, spreading false information or viruses, spamming, or interfering with the security features of the Site."
      ]
    },
    refund: {
      heading: "10. Refund Policy",
      p1Bold: "No refunds on successful on-chain transactions:",
      p1Text:
        " We do not offer refunds for any blockchain transaction that has completed successfully on the network - including, without limitation, account minting, posts, reposts, quote posts, comments, fee-module attachment, token transfers, or other protocol interactions initiated through the Site. All such transactions are final, irreversible, and not subject to refunds by us.",
      p2Before:
        "In the event that account minting fails after you have paid us directly for that minting service (where applicable), you may be eligible to request a refund. To request a refund, please visit our",
      p2Bold: "Refunds for failed account minting:",
      p3: "This policy is designed to be clear and straightforward: we do not control the blockchain, and successful on-chain activity cannot be unwound through the Site. Separate from minting services, protocol and network fees paid through your wallet are not paid to us and are not refundable by us."
    },
    services: {
      heading: "3. Services",
      listItems: [
        "Your account is your responsibility.",
        "You are responsible for securing the wallet that contains your accounts.",
        "You bear sole responsibility for evaluating the Site and its features."
      ],
      paragraphs: [
        "On the Site, Lens user accounts are referred to as 'accounts.'",
        "The Site allows you to interact with the Lens, including posts, reposts, quote posts, comments and other content-related actions.",
        "Certain actions on the Site - including publishing a post, reposting, quote posts, commenting, and related protocol steps such as attaching or paying network fee modules - may require one or more blockchain transactions. Those transactions can incur network or protocol fees (for example, in native tokens on the underlying network). Fee amounts, required steps, and wallet prompts can change over time and are determined by the Lens Protocol, underlying networks, and your wallet provider, not by us. We do not collect those fees and do not control whether a transaction succeeds, fails, or how much gas or other costs you pay.",
        "We reserve the right - but are not obligated to - limit the provision of Accounts or Services to any person, geographic region or jurisdiction. We may exercise this right on a case-by-case basis in our sole discretion.",
        "It is important to understand that neither we nor any affiliated entity is a party to any transaction on the blockchain networks underlying the Lens; we do not have possession, custody or control over any items on your wallet and we do not have possession, custody, ability to delete or control over any items on any user's wallet or interactions with the Lens.",
        "If you're not comfortable with interacting with an inherently transparent blockchain, you should not engage with our Site to create and manage content on the Lens. You are solely responsible for the safekeeping of the private key associated with the blockchain address used to interact with the Lens.",
        "Our Site lets you upload text, pictures, and videos hosted on a third-party provider, the Lens Storage Node. We are not responsible for any action or omission taken by the Lens Storage Node as it pertains to the user interface or otherwise. The use and access of any third-party products or services, including through the Site, is at your own risk.",
        "The Lens is deployed on blockchain-based networks, and we are not responsible for the operation of such networks."
      ],
      walletBold:
        "The transactions on the blockchain, including the transfer of tokens and the data attached to them, are permanent and cannot be undone."
    },
    termination: {
      heading: "12. Termination and Cancellation",
      paragraphs: [
        "This Agreement is effective unless and until terminated by either you or us. You may terminate the Agreement with us at any time by not accessing the Site.",
        "If in our sole judgment you fail to comply with the terms, we reserve the right to terminate our Agreement with you and deny you access to the Site."
      ]
    },
    thirdParty: {
      heading: "6. Third-Party Services & Websites",
      paragraphs: [
        "We are not responsible for the content or services of any third-party, including, without limitation, any network, or apps like Discord, or any EVM Wallets, and we make no representations regarding the content or accuracy of any third-party services or materials. Those are governed by the terms of use of the third-party providers.",
        "Please review carefully the third-party's policies and practices and make sure you understand them before you engage in any transaction. Complaints, claims, concerns, or questions regarding third-party products should be directed to the third-party."
      ]
    }
  },
  supportCenter: "support center",
  title: "Terms & Conditions",
  updatedAt: "May 15, 2026",
  updatedLabel: "Updated"
};
