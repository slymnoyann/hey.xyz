export interface HowItWorksPageContent {
  pageTitle: string;
  title: string;
  metaDescription?: string;
  updatedAt: string;
  updatedLabel: string;
  lensUrl: string;
  lensDocsUrl: string;
  sections: {
    summary?: {
      heading: string;
      points: readonly [string, string, string, string, string];
    };
    whatHeyIs: { heading: string; beforeLink: string; afterLink: string };
    wallet: { heading: string; paragraph: string };
    creating: {
      heading: string;
      p1: string;
      p2Before: string;
      p2Bold: string;
      p2After: string;
    };
    walletPrompts: {
      heading: string;
      beforeBold: string;
      bold: string;
      afterBold: string;
    };
    networkFees: {
      heading: string;
      p1: string;
      p1Bold: string;
      p1After: string;
      p2: string;
      p3Before: string;
      p3Bold: string;
      p3After: string;
    };
    costs: {
      heading: string;
      p1: string;
      p2Before: string;
      termsLink: string;
      p2After: string;
    };
    storage: {
      heading: string;
      beforePrivacy: string;
      privacyLink: string;
      afterPrivacy: string;
    };
    learnMore: {
      heading: string;
      lensDocs: string;
      support: string;
      terms: string;
      privacy: string;
    };
  };
}

export const howItWorksPage: HowItWorksPageContent = {
  lensDocsUrl: "https://docs.lens.xyz/docs/what-is-lens",
  lensUrl: "https://www.lens.xyz",
  metaDescription:
    "Learn how Hey works with Lens, your wallet, on-chain posts, and social payment fees.",
  pageTitle: "How Hey works",
  sections: {
    costs: {
      heading: "6. Costs, fees, and finality",
      p1: "Beyond the Social Payment totals above, fees and gas costs follow network and market conditions, not Hey. Amounts can change; your wallet is the source of truth for what you will pay. You may incur costs even if an action later fails for reasons outside Hey's control.",
      p2After: " (including section 10).",
      p2Before:
        "Successful blockchain transactions are final. For refund and on-chain finality terms, see our ",
      termsLink: "Terms & Conditions"
    },
    creating: {
      heading: "3. Creating posts, comments, quote posts, and reposts",
      p1: "When you publish or interact with content through Hey, the app prepares requests that are ultimately confirmed on the blockchain. Depending on the action, that may include creating or updating on-chain records, attaching protocol modules, or paying protocol fees in the native token expected by the network (for example native {symbol} on Lens Chain where applicable). Text and media are typically uploaded to decentralized storage via the Lens stack; the Site surfaces that content in the user interface.",
      p2After:
        " and cannot be undone through Hey. What you can edit or delete in the product may still leave traces on-chain or in indexes according to Lens and network rules.",
      p2Before: "You should assume that successful on-chain steps are ",
      p2Bold: "permanent"
    },
    learnMore: {
      heading: "8. Learn more",
      lensDocs: "Lens documentation",
      privacy: "Privacy Policy",
      support: "Support",
      terms: "Terms & Conditions"
    },
    networkFees: {
      heading: "5. Network fees on publications (native {symbol})",
      p1: "For many actions, after your content is on-chain and indexed, Hey walks you through a Social Payment step: you attach a fee module to the publication, then send the required native {symbol} in a separate transaction. That payment is split on-chain between the protocol treasury and, for some actions, the ",
      p1After:
        " (the account you comment on, repost, or quote). The split is fixed by the protocol module Hey uses, not by a manual Hey invoice.",
      p1Bold: "author of the post you interact with",
      p2: "Current totals configured in Hey before network gas (all amounts below are in {symbol}):",
      p3After:
        " for the publication transaction and for each fee step. Gas is separate from the amounts above. Numbers can change if the Lens protocol or this app is updated; your wallet always shows the exact native value you are about to send.",
      p3Before: "You also pay ",
      p3Bold: "gas"
    },
    storage: {
      afterPrivacy:
        " explains how Hey handles information on the Site (including analytics).",
      beforePrivacy:
        "Media and metadata may be stored or routed through Lens-related storage and infrastructure providers. Using Hey also means relying on your wallet vendor, RPC providers, and public blockchains, each governed by its own terms and privacy practices. Our ",
      heading: "7. Content storage and third parties",
      privacyLink: "Privacy Policy"
    },
    summary: {
      heading: "In five points",
      points: [
        "Hey is a Lens client: your social graph and posts live on public networks, not a closed Hey database.",
        "You sign in with a wallet you control. Hey never holds your keys or custody of your funds.",
        "Publishing and interacting can create on-chain records, so treat successful steps as permanent.",
        "Some flows need more than one wallet confirmation; keep this tab open and read each prompt.",
        "Social Payment fees in {symbol} are separate from gas; totals appear in your wallet before you send."
      ] as const
    },
    wallet: {
      heading: "2. Your wallet and your account",
      paragraph:
        "You sign in with an EVM-compatible wallet. Your wallet holds the keys that control your Lens account on-chain. Hey does not have custody of your private keys, does not control funds in your wallet, and is not a party to transactions between you, the network, and smart contracts. You are responsible for keeping your wallet and seed phrase safe and for reviewing every approval and transaction your wallet shows you."
    },
    walletPrompts: {
      afterBold:
        " separate wallet confirmations. For example, one step may register or attach a protocol fee module to a publication and another may pay the associated network fee. Each step is a distinct transaction. Keep this browser tab open until the flow completes, and read each prompt in your wallet carefully before you confirm.",
      beforeBold: "Some flows require ",
      bold: "several",
      heading: "4. Why your wallet may ask more than once"
    },
    whatHeyIs: {
      afterLink:
        ", a decentralized social graph on public blockchain networks. The Site helps you read, create, and interact with content (posts, reposts, quote posts, comments, and more) that is anchored on-chain and stored using protocol-related infrastructure, not on Hey's own closed database as the source of truth.",
      beforeLink: "Hey is a client for the ",
      heading: "1. What Hey is"
    }
  },
  title: "How Hey works",
  updatedAt: "May 15, 2026",
  updatedLabel: "Updated"
};
