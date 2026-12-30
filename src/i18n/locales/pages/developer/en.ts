interface DeveloperGuideStep {
  body: string;
  title: string;
}

export interface DeveloperPageContent {
  copyLabel: string;
  metaDescription: string;
  pageTitle: string;
  subtitle: string;
  title: string;
  updatedAt: string;
  updatedLabel: string;
  toc: {
    bot: string;
    clients: string;
    contracts: string;
    fees: string;
    overview: string;
    publish: string;
    resources: string;
  };
  overview: {
    heading: string;
    paragraphs: string[];
  };
  clients: {
    heading: string;
    intro: string;
    notes: string[];
    steps: DeveloperGuideStep[];
  };
  contracts: {
    heading: string;
    intro: string;
    rows: {
      action: string;
      actionHub: string;
      app: string;
      feed: string;
      grove: string;
      graphql: string;
      postRule: string;
      rpc: string;
    };
  };
  fees: {
    heading: string;
    intro: string;
    bullets: string[];
  };
  publish: {
    heading: string;
    intro: string;
    steps: DeveloperGuideStep[];
  };
  bot: {
    heading: string;
    intro: string;
    notes: string[];
    steps: DeveloperGuideStep[];
  };
  resources: {
    heading: string;
    intro: string;
  };
}

export const developerPage: DeveloperPageContent = {
  bot: {
    heading: "Reference: Hey News bot",
    intro:
      "@heynews is an unattended publisher. A scheduled job reads RSS, skips duplicates, pays Social Payment, and posts into topic communities. People read the result on Hey; nobody opens the website to compose.",
    notes: [
      "Runs about hourly. Deduplicates similar titles and links for 24 hours.",
      "Each topic maps to a Lens group + group feed. The bot account must be a member of that group.",
      "CreatePost includes the group address on the V2 rule so group-aware splits apply.",
      "Keep signing keys and cron secrets off the client. This page does not document private credentials."
    ],
    steps: [
      {
        body: "Cron selects a feed group (world, technology, bitcoin, and others), fetches RSS, resolves Google News wrappers to the article URL, and drops items already posted.",
        title: "Ingest"
      },
      {
        body: "Format a short text-only post (headline, source, link). Authenticate as the Hey News Lens account.",
        title: "Compose off-site"
      },
      {
        body: "payForInteraction POST, Grove upload, CreatePost on that group’s feed with the Social Payment rule.",
        title: "Settle on-chain"
      },
      {
        body: "Wait for the indexer, then the post appears in the community and in Hey’s global surfaces that include that feed.",
        title: "It shows up on Hey"
      }
    ]
  },
  clients: {
    heading: "Integrate Social Payment in another client",
    intro:
      "A compatible client attaches Hey’s current post rule when creating a post, prepays the original-post fee, then pays again when the viewer comments, reposts, or quotes. Hey hides unpaid Social Payment publications from its feeds until the fee lands.",
    notes: [
      "Authenticate with Lens GraphQL (account owner or account manager) and the Hey app id.",
      "Keep a 600-second prepaid TTL. Pay the original-post fee shortly before CreatePost, not hours earlier.",
      "On group feeds, pass the group address in the rule params and in payForInteraction.",
      "Do not send the Social Payment value to the Action Hub as msg.value for this V2 rule. Call payForInteraction on the post-rule contract through the Lens account’s executeTransactions.",
      "Older posts may still carry V1 rules or the unknown post action. New work should target the current V2 post rule address listed below."
    ],
    steps: [
      {
        body: "Create the root post with rules.required.unknownRule set to the current Social Payment post rule, executeOn CREATING_POST, posts/replies/reposts/quotes restricted, and prepaidTtlSeconds = 600.",
        title: "Attach the rule on create"
      },
      {
        body: "Before CreatePost, call payForInteraction with actionType 0 (POST), entityId 0, configSalt bytes32(0), value 0.09 GHO. Hey News does this from the Lens account, so the GHO is held by the account and not by the EOA.",
        title: "Prepay the original post"
      },
      {
        body: "Upload Lens metadata (text-only 3.0.0 or richer schemas) to Grove, then pass the returned lens:// URI as contentUri.",
        title: "Store metadata on Grove"
      },
      {
        body: "After a comment, repost, or quote is indexed, pay the same 0.09 GHO with actionType 1, 2, or 3 and the publication entity id. Split between author, group, and treasury is enforced on-chain.",
        title: "Pay again on engagement"
      }
    ]
  },
  contracts: {
    heading: "Network and contract addresses",
    intro:
      "Lens Chain id 232. Native token is GHO (system address 0x…800A). Tap a row to copy.",
    rows: {
      action: "Legacy unknown post action (older publications)",
      actionHub: "Lens Action Hub",
      app: "Hey app id (authenticate / attribution)",
      feed: "Lens global feed (omit feed to default here)",
      graphql: "Lens GraphQL",
      grove: "Grove storage",
      postRule: "Social Payment post rule V2 (attach on new posts)",
      rpc: "Lens RPC"
    }
  },
  copyLabel: "Copy",
  fees: {
    bullets: [
      "0 = POST (original publication prepaid)",
      "1 = COMMENT",
      "2 = REPOST",
      "3 = QUOTE (QT)",
      "Likes stay free. Only comment, repost, quote, and the original post fee are Social Payment.",
      "Author / group / treasury splits for comments, quotes, and group posts follow the on-chain table on /social-payment. Trust the wallet total if it ever differs from this page."
    ],
    heading: "Fees and action types",
    intro:
      "V2 is a flat 0.09 GHO per paid action, before gas. Action type is a uint8 encoded in payForInteraction."
  },
  metaDescription:
    "Integrate Hey Social Payment in your Lens client and publish to Hey without opening the website, using the same path as the Hey News bot.",
  overview: {
    heading: "What this guide covers",
    paragraphs: [
      "Hey is a Lens client. Posts, comments, reposts, and quotes live on Lens Chain. Social Payment is the on-chain fee that makes those actions settle in GHO and share value with authors.",
      "Other apps can use the same contracts, GraphQL, and Grove upload path. They do not need Hey’s UI. The Hey News bot (@heynews) already publishes this way: RSS in, on-chain post out, permalink on hey.xyz.",
      "Use Hey’s app id when you authenticate if you want the publication attributed to Hey. Fund the Lens account with GHO before you send the Social Payment transaction. Gas is separate from the 0.09 GHO Social Payment fee."
    ]
  },
  pageTitle: "Developer guide • Hey",
  publish: {
    heading: "Publish without opening hey.xyz",
    intro:
      "Any backend, bot, or CLI that can sign as a Lens account (or an account manager) can publish. The site is only a viewer. Hey News never loads the composer.",
    steps: [
      {
        body: "challenge + authenticate with app = Hey app id. Direct owner uses accountOwner; a bot key uses accountManager.",
        title: "Sign in to Lens"
      },
      {
        body: "Leave at least 0.09 GHO on the Lens account (not only the EOA) plus gas.",
        title: "Fund GHO"
      },
      {
        body: "Pay POST on the post rule, upload metadata, CreatePost, then poll post({ txHash }) until slug is indexed.",
        title: "Pay, upload, create, wait"
      },
      {
        body: "The canonical URL is https://hey.xyz/posts/{slug}. Optional: also post the same item to a group feed if the account is a member.",
        title: "Share the permalink"
      }
    ]
  },
  resources: {
    heading: "Keep reading",
    intro: "Product rules for humans, and the Lens docs for the GraphQL schema."
  },
  subtitle: "Social Payment for clients · headless publishing",
  title: "Developer",
  toc: {
    bot: "Hey News bot",
    clients: "Client integration",
    contracts: "Addresses",
    fees: "Fees & action types",
    overview: "Overview",
    publish: "Publish without the app",
    resources: "Resources"
  },
  updatedAt: "2 Sep 2026",
  updatedLabel: "Updated"
};
