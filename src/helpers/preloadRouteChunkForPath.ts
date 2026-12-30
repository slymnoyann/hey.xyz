/**
 * Route code is not data: it never goes stale, so it can be warmed on hover or
 * on idle without any freshness window. The post / account / group views have
 * their own preloaders (`preloadViewPostChunk` and friends); this table covers
 * the first-segment routes that the left rail links to, and the text pages.
 *
 * Wallet stays absent — it pulls the web3 stack and must stay
 * interaction-bound (see docs/perf-js.md). The stock list and the bridge do not:
 * their wallet reads are separate chunks that load after the page has painted.
 */
const routeChunkLoaders: Array<{
  load: () => Promise<unknown>;
  segment: string;
}> = [
  {
    load: () => import("@/components/Bridge"),
    segment: "bridge"
  },
  {
    load: () => import("@/components/Search"),
    segment: "search"
  },
  {
    load: () => import("@/components/Notification"),
    segment: "notifications"
  },
  {
    load: () => import("@/components/Messages"),
    segment: "messages"
  },
  {
    load: () => import("@/components/Bookmarks"),
    segment: "bookmarks"
  },
  {
    load: () => import("@/components/Community"),
    segment: "community"
  },
  {
    load: () => import("@/components/Groups"),
    segment: "my-community"
  },
  {
    load: () => import("@/components/Connect"),
    segment: "connect"
  },
  {
    load: () => import("@/components/Pages/AuthorPayoutLeaderboard"),
    segment: "leaderboard"
  },
  {
    load: () => import("@/components/Pages/UserRewardsLeaderboard"),
    segment: "user-rewards"
  },
  {
    load: () => import("@/components/Pages/SocialPayment"),
    segment: "social-payment"
  },
  {
    load: () => import("@/components/Pages/Referral"),
    segment: "referral"
  },
  {
    load: () => import("@/components/Premium"),
    segment: "premium"
  },
  {
    load: () => import("@/components/Stock"),
    segment: "stock"
  },
  {
    load: () => import("@/components/Topic"),
    segment: "topic"
  },
  {
    load: () => import("@/components/Pages/Bot"),
    segment: "bot"
  },
  {
    load: () => import("@/components/Pages/Copyright"),
    segment: "copyright"
  },
  {
    load: () => import("@/components/Pages/Developer"),
    segment: "developer"
  },
  {
    load: () => import("@/components/Pages/Guidelines"),
    segment: "guidelines"
  },
  {
    load: () => import("@/components/Pages/HowItWorks"),
    segment: "how-it-works"
  },
  {
    load: () => import("@/components/Pages/Privacy"),
    segment: "privacy"
  },
  {
    load: () => import("@/components/Pages/Support"),
    segment: "support"
  },
  {
    load: () => import("@/components/Pages/Terms"),
    segment: "terms"
  }
];

const preloadedSegments = new Set<string>();

const findRouteChunkLoader = (href: string) => {
  const pathname = href.split(/[?#]/)[0];
  const segment = pathname.startsWith("/") ? pathname.split("/")[1] : "";

  return segment
    ? routeChunkLoaders.find((row) => row.segment === segment)
    : undefined;
};

/** The code of the page at `href`, for a caller that waits for it. */
export const loadRouteChunkForPath = (href: string): Promise<unknown> | null =>
  findRouteChunkLoader(href)?.load() ?? null;

export const preloadRouteChunkForPath = (href: string): void => {
  const entry = findRouteChunkLoader(href);

  if (!entry || preloadedSegments.has(entry.segment)) {
    return;
  }

  const { segment } = entry;

  preloadedSegments.add(segment);

  void entry.load().catch(() => {
    // Speculative warm: a miss must retry on the next intent, never surface.
    preloadedSegments.delete(segment);
  });
};

/**
 * A desktop pointer warms a route while it travels to the link; a thumb has
 * no hover, so the phone's first tap on a tab waited for its chunk over a
 * mobile connection. The bottom bar only has a handful of destinations, so
 * warm them once the page is idle — unless the reader asked to save data or
 * is on a 2G link, where the bytes matter more than the wait.
 */
export const warmPhoneTabRoutes = (paths: readonly string[]): void => {
  const connection = (
    navigator as Navigator & {
      connection?: { effectiveType?: string; saveData?: boolean };
    }
  ).connection;

  if (connection?.saveData || /2g/.test(connection?.effectiveType ?? "")) {
    return;
  }

  for (const path of paths) {
    preloadRouteChunkForPath(path);
  }
};
