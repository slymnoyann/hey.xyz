import type { ApolloClient } from "@apollo/client";
import buildFollowingTimelineRequest from "@/helpers/buildFollowingTimelineRequest";
import { feedTimelineDocument } from "@/helpers/feedQueryDocuments";
import { warmFirstLinkPreviews } from "@/helpers/firstLinkPreviews";
import {
  consumeFollowingTimelineBootstrap,
  isFollowingTimelineBootstrapPending,
  waitForFollowingTimelineBootstrap
} from "@/helpers/followingTimelineBootstrap";
import { preloadHomeTimelineChunk } from "@/helpers/prefetchGuestHomeFeed";
import sanitizeGraphFollowCount from "@/helpers/sanitizeGraphFollowCount";
import {
  AccountStatsDocument,
  type AccountStatsQuery
} from "@/indexer/generated";

const warmedAccountKeys = new Set<string>();

const readCachedFollowingCount = (
  client: ApolloClient<object>,
  accountAddress: string
): number | null => {
  try {
    const cached = client.readQuery<AccountStatsQuery>({
      query: AccountStatsDocument,
      variables: { request: { account: accountAddress } }
    });

    if (!cached?.accountStats?.graphFollowStats) {
      return null;
    }

    return sanitizeGraphFollowCount(
      cached.accountStats.graphFollowStats.following
    );
  } catch {
    return null;
  }
};

const prefetchAccountStats = (
  client: ApolloClient<object>,
  accountAddress: string
) =>
  client.query({
    fetchPolicy: "cache-first",
    query: AccountStatsDocument,
    variables: { request: { account: accountAddress } }
  });

const prefetchTimeline = async (
  client: ApolloClient<object>,
  accountAddress: string
) => {
  const request = buildFollowingTimelineRequest(accountAddress);

  // The pre-React fetch for this exact page may still be on the wire: let it
  // land and seed the cache instead of sending the same query alongside it.
  if (isFollowingTimelineBootstrapPending()) {
    await waitForFollowingTimelineBootstrap();
  }

  consumeFollowingTimelineBootstrap(client, request);

  const { data } = await client.query({
    fetchPolicy: "cache-first",
    query: feedTimelineDocument,
    variables: { request }
  });

  warmFirstLinkPreviews(data?.timeline?.items);
};

/**
 * Prefetch Following feed GraphQL. Stats and timeline run in parallel unless
 * cache already proves following === 0 (skip timeline).
 */
const prefetchFollowingHomeFeedQueries = async (
  client: ApolloClient<object>,
  accountAddress: string
): Promise<void> => {
  const cachedFollowingCount = readCachedFollowingCount(client, accountAddress);

  if (cachedFollowingCount === 0) {
    await prefetchAccountStats(client, accountAddress);
    return;
  }

  await Promise.all([
    prefetchAccountStats(client, accountAddress),
    prefetchTimeline(client, accountAddress)
  ]);
};

/** Warm Following tab JS + GraphQL immediately on the logged-in home path. */
export const warmFollowingHomeFeedColdPath = (
  client: ApolloClient<object>,
  accountAddress: string | null | undefined
): void => {
  if (!accountAddress) {
    return;
  }

  const accountKey = accountAddress.toLowerCase();
  if (warmedAccountKeys.has(accountKey)) {
    return;
  }

  warmedAccountKeys.add(accountKey);
  void preloadHomeTimelineChunk();
  void prefetchFollowingHomeFeedQueries(client, accountAddress).catch(() => {
    warmedAccountKeys.delete(accountKey);
  });
};
