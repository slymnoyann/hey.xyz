import { getDefaultCreatorAwardsMonth } from "@/data/creatorAwardsMonths";
import { getDefaultUserRewardsMonth } from "@/data/userRewardsMonths";
import { appQueryClient } from "@/helpers/appQueryClient";
import { loadStockWhatIf } from "@/helpers/loadStockWhatIf";
import { INTENT_FRESHNESS_MS } from "@/helpers/navigation/intentFreshness";
import { getSupabaseConfig } from "@/helpers/supabase/getSupabaseConfig";
import apolloClient from "@/indexer/apollo/authenticatedClient";
import { accountStore } from "@/store/persisted/useAccountStore";

/**
 * Measured gap: on a first visit to a data-backed rail route the request only
 * started ~700 ms after the route chunk arrived (chunk → parse → mount →
 * effect → fetch). Warming the page's own first-page read on hover, or on
 * pointerdown for touch, starts it while the code is still downloading.
 *
 * Leaderboard warmers call the exact fetcher the page calls on mount, so the
 * warm result is consumed from `withRouteDataCache` instead of being thrown
 * away. The stock list uses the same React Query key as the page.
 * Routes whose first read depends on the viewer (analytics, bookmarks,
 * notifications) are deliberately absent: warming them would fire a request
 * the page cannot reuse.
 */
interface RouteDataWarmer {
  path: string;
  warm: () => Promise<unknown>;
}

const viewerAddress = (): string | undefined =>
  accountStore.getState().currentAccount?.address;

const warmPeopleToFollow = async (): Promise<void> => {
  const { connectPinnedAccountsQuery, connectPremiumAccountsQuery } =
    await import("@/helpers/suggestedAccountsQueries");

  await Promise.all([
    appQueryClient.prefetchQuery(connectPinnedAccountsQuery(apolloClient)),
    appQueryClient.prefetchInfiniteQuery(
      connectPremiumAccountsQuery(apolloClient, viewerAddress())
    )
  ]);
};

const routeDataWarmers: RouteDataWarmer[] = [
  {
    path: "/community",
    warm: async () => {
      const { communityGroupsQuery } = await import(
        "@/helpers/communityGroupsQuery"
      );

      return appQueryClient.prefetchQuery(
        communityGroupsQuery(apolloClient, viewerAddress())
      );
    }
  },
  {
    path: "/connect",
    warm: warmPeopleToFollow
  },
  {
    path: "/leaderboard",
    warm: async () => {
      const { fetchAuthorPayoutTotalsPage, fetchLeaderboardStats } =
        await import("@/helpers/supabase/fetchAuthorPayoutTotalsLeaderboard");

      await Promise.all([
        fetchAuthorPayoutTotalsPage(0),
        fetchLeaderboardStats()
      ]);
    }
  },
  {
    path: "/search",
    // Before anything is typed it opens with the same people.
    warm: warmPeopleToFollow
  },
  {
    path: "/user-rewards",
    warm: async () => {
      const { fetchUserRewardsTop } = await import(
        "@/helpers/supabase/fetchUserRewardsLeaderboard"
      );

      return fetchUserRewardsTop(getDefaultUserRewardsMonth());
    }
  },
  {
    path: "/social-payment/leaderboard",
    warm: async () => {
      const { fetchAuthorPayoutLeaderboardTop } = await import(
        "@/helpers/supabase/fetchAuthorPayoutLeaderboard"
      );

      return fetchAuthorPayoutLeaderboardTop(getDefaultCreatorAwardsMonth());
    }
  }
];

const lastWarmAt = new Map<string, number>();

const now = (): number =>
  typeof performance === "undefined" ? Date.now() : performance.now();

const resolveWarmer = (pathname: string): RouteDataWarmer | undefined =>
  routeDataWarmers.find(
    (row) => pathname === row.path || pathname.startsWith(`${row.path}/`)
  );

const TOPIC_PATH = /^\/topic\/(\w+)\/?$/;

const warmTopicPosts = (tag: string): void => {
  void import("@/helpers/prefetchSearchPostsQuery")
    .then(({ prefetchSearchPostsQuery }) => {
      prefetchSearchPostsQuery(apolloClient, `#${tag}`);
    })
    .catch(() => {});
};

const warmStockCatalog = (): void => {
  const at = now();
  const previous = lastWarmAt.get("/stock");

  if (previous !== undefined && at - previous < INTENT_FRESHNESS_MS) {
    return;
  }

  lastWarmAt.set("/stock", at);

  void Promise.all([
    import("@/helpers/tokenizedStocks"),
    import("@/helpers/tokenizedStockIndexCache")
  ])
    .then(
      ([
        { tokenizedStockCatalogQueryKey, tokenizedStockCatalogStaleTime },
        { fetchAndKeepStockCatalog }
      ]) =>
        appQueryClient.prefetchQuery({
          queryFn: ({ signal }) => fetchAndKeepStockCatalog(signal),
          queryKey: tokenizedStockCatalogQueryKey(),
          staleTime: tokenizedStockCatalogStaleTime
        })
    )
    .catch(() => {
      lastWarmAt.delete("/stock");
    });
};

/** This browser last saw the reader with stocks of their own. */
const isKnownStockHolder = async (): Promise<boolean> => {
  const owner = accountStore.getState().currentAccount?.owner;

  if (!owner) {
    return false;
  }

  const { recallStockOutline } = await import("@/helpers/stockWalletMemory");

  return Boolean(recallStockOutline(owner)?.count);
};

/**
 * What a stock page opens on, beside the catalog rather than after it: a
 * holder's portfolio card, a stock's own month and years, or on the list the
 * company its "what if" opens on.
 */
const warmStockCharts = async (pathname: string): Promise<void> => {
  const symbol = pathname.split("/")[2]?.replace(/^(?:\$|%24)/i, "");

  if (!symbol && (await isKnownStockHolder())) {
    const { loadStockPortfolio } = await import("@/helpers/loadStockPortfolio");
    await loadStockPortfolio();
    return;
  }

  void loadStockWhatIf().catch(() => {});
  void Promise.all([
    import("@/helpers/tokenizedStocks"),
    import("@/helpers/stockWhatIf"),
    import("@/helpers/readStockBootstrap")
  ])
    .then(
      ([
        {
          fetchTokenizedStock,
          STOCK_DEFAULT_RANGE,
          TOKENIZED_STOCK_STALE_MS,
          tokenizedStockQueryKey
        },
        { FIRST_WHAT_IF_SYMBOL, WHAT_IF_DEFAULT_PERIOD },
        { readStockBootstrap }
      ]) => {
        const name = symbol || FIRST_WHAT_IF_SYMBOL;
        // The server may have put the month into the page already.
        const ranges =
          symbol && !readStockBootstrap(symbol)?.stock
            ? [STOCK_DEFAULT_RANGE, WHAT_IF_DEFAULT_PERIOD]
            : [WHAT_IF_DEFAULT_PERIOD];

        for (const range of ranges) {
          void appQueryClient.prefetchQuery({
            queryFn: ({ signal }) => fetchTokenizedStock(name, range, signal),
            queryKey: tokenizedStockQueryKey(name, range),
            staleTime: TOKENIZED_STOCK_STALE_MS
          });
        }
      }
    )
    .catch(() => {});
};

/** Warms the fast `/stocks?fast=1` picker catalog on intent (hover/focus). */
export const prefetchStockPickerCatalog = (): void => {
  const at = now();
  const previous = lastWarmAt.get("/stocks?fast=1");

  if (previous !== undefined && at - previous < INTENT_FRESHNESS_MS) {
    return;
  }

  lastWarmAt.set("/stocks?fast=1", at);

  void import("@/helpers/tokenizedStocks")
    .then(
      ({
        fetchTokenizedStockPickerCatalog,
        TOKENIZED_STOCK_CATALOG_STALE_MS,
        tokenizedStockCatalogQueryKey,
        tokenizedStockPickerCatalogQueryKey
      }) => {
        const existingFull = appQueryClient.getQueryData<{
          tokens?: unknown[];
        } | null>(tokenizedStockCatalogQueryKey());

        if (existingFull?.tokens?.length) {
          return;
        }

        return appQueryClient.prefetchQuery({
          queryFn: ({ signal }) => fetchTokenizedStockPickerCatalog(signal),
          queryKey: tokenizedStockPickerCatalogQueryKey(),
          staleTime: TOKENIZED_STOCK_CATALOG_STALE_MS
        });
      }
    )
    .catch(() => {
      lastWarmAt.delete("/stocks?fast=1");
    });
};

export const prefetchRouteDataForPath = (href: string): void => {
  const pathname = href.split(/[?#]/)[0];

  if (!pathname.startsWith("/")) {
    return;
  }

  if (pathname === "/stock" || pathname.startsWith("/stock/")) {
    warmStockCatalog();
    void warmStockCharts(pathname).catch(() => {});
  }

  const topic = TOPIC_PATH.exec(pathname)?.[1];

  if (topic) {
    warmTopicPosts(topic);
    return;
  }

  // Only an empty search opens with suggestions: words or a tab ask for more.
  if (pathname === "/search" && href !== pathname) {
    return;
  }

  if (!getSupabaseConfig()) {
    return;
  }

  const warmer = resolveWarmer(pathname);

  if (!warmer) {
    return;
  }

  const at = now();
  const previous = lastWarmAt.get(warmer.path);

  if (previous !== undefined && at - previous < INTENT_FRESHNESS_MS) {
    return;
  }

  lastWarmAt.set(warmer.path, at);

  void warmer.warm().catch(() => {
    // Speculative warm: a failed request must retry on the next intent.
    lastWarmAt.delete(warmer.path);
  });
};

export const resetRouteDataPrefetch = (): void => {
  lastWarmAt.clear();
};
