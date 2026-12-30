import type { AccountAnalyticsRangeKey } from "@/data/postAnalytics";
import type {
  AnalyticsFormat,
  AnalyticsPostSort
} from "@/helpers/analytics/buildAccountAnalytics";

export interface AccountAnalyticsPageContent {
  chart: {
    dataStartNote: string;
    emptyBody: string;
    emptyTitle: string;
    legendNoData: string;
    scaleLabel: string;
    tooltipViews: string;
    weeklyLabel: string;
  };
  empty: {
    body: string;
    title: string;
  };
  engagement: {
    note: string;
    title: string;
  };
  error: string;
  errorRetry: string;
  formats: {
    labels: Record<AnalyticsFormat, string>;
    title: string;
  };
  hours: {
    title: string;
  };
  lifetimeNote: string;
  pageTitle: string;
  perPostNote: string;
  posts: {
    empty: string;
    engagements: string;
    rate: string;
    rangeViews: string;
    showLess: string;
    showMoreWithCount: string;
    sortLabel: string;
    sorts: Record<AnalyticsPostSort, string>;
    title: string;
  };
  range: {
    label: string;
    options: Record<AccountAnalyticsRangeKey, string>;
  };
  share: {
    button: string;
    copyImage: string;
    copyText: string;
    dialogTitle: string;
    download: string;
    imageCopied: string;
    postTextLabel: string;
    shareOnHey: string;
    textCopied: string;
  };
  stats: {
    averagePerPost: string;
    ceilingNote: string;
    change: string;
    dailyAverage: string;
    engagements: string;
    lifetimeViews: string;
    peakDay: string;
    postsPublished: string;
    rangeViews: string;
    rate: string;
    scanning: string;
  };
  subtitle: string;
  title: string;
  upgradePrompt: {
    afterLink: string;
    beforeLink: string;
    linkLabel: string;
  };
  weekdays: {
    note: string;
    title: string;
  };
}

export const accountAnalyticsPage: AccountAnalyticsPageContent = {
  chart: {
    dataStartNote: "Daily data collection started on {date}.",
    emptyBody:
      "We are still collecting daily view data, so there is nothing to chart for this range yet. Your lifetime total is unaffected.",
    emptyTitle: "Not enough data yet",
    legendNoData: "Not collected yet",
    scaleLabel: "Daily views",
    tooltipViews: "{count} views",
    weeklyLabel: "Weekly views"
  },
  empty: {
    body: "You did not publish any posts in the selected period. Try a longer range.",
    title: "No posts in this range"
  },
  engagement: {
    note: "On posts you published in this period",
    title: "Engagement"
  },
  error: "We could not load your analytics. Please try again.",
  errorRetry: "Try again",
  formats: {
    labels: {
      article: "Article",
      audio: "Audio",
      image: "Photo",
      link: "Link",
      other: "Other",
      text: "Text",
      video: "Video"
    },
    title: "What works best"
  },
  hours: {
    title: "When to post"
  },
  lifetimeNote:
    "All-time views also include views from before daily counting began. Days follow UTC; posting hours follow your own clock. Engagement rate is engagements divided by views.",
  pageTitle: "Analytics • Hey",
  perPostNote: "Average views per post",
  posts: {
    empty: "No posts in this range.",
    engagements: "{count} engagements",
    rangeViews: "{count} views",
    rate: "{rate} rate",
    showLess: "Show less",
    showMoreWithCount: "Show {count} more",
    sortLabel: "Sort posts by",
    sorts: {
      engagements: "Engagement",
      rate: "Rate",
      views: "Views"
    },
    title: "Your posts"
  },
  range: {
    label: "Date range",
    options: {
      "1y": "1Y",
      "2w": "2W",
      "3m": "3M",
      "4w": "4W",
      "7d": "7D"
    }
  },
  share: {
    button: "Share card",
    copyImage: "Copy image",
    copyText: "Copy text",
    dialogTitle: "Share analytics card",
    download: "Download",
    imageCopied: "Card image copied",
    postTextLabel: "Share text",
    shareOnHey: "Share on Hey",
    textCopied: "Share text copied"
  },
  stats: {
    averagePerPost: "Views per post",
    ceilingNote: "Only your newest {count} posts were counted.",
    change: "vs. previous period",
    dailyAverage: "Daily average",
    engagements: "Engagements",
    lifetimeViews: "All-time views",
    peakDay: "Best day",
    postsPublished: "Posts published",
    rangeViews: "Views",
    rate: "Engagement rate",
    scanning: "Reading your posts…"
  },
  subtitle: "How your posts perform on Hey.",
  title: "Analytics",
  upgradePrompt: {
    afterLink: " to see how many views your posts get.",
    beforeLink: "Analytics is available to active Premium members. ",
    linkLabel: "Subscribe on Premium"
  },
  weekdays: {
    note: "Average views per day",
    title: "Busiest days"
  }
};
