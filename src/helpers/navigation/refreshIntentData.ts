import type { ApolloClient } from "@apollo/client";
import {
  accountIntentKey,
  isIntentFresh,
  markAccountIntentFresh,
  markIntentFresh,
  postIntentKey
} from "@/helpers/navigation/intentFreshness";
import {
  runPrefetchOnce,
  shouldSkipNetworkPrefetch
} from "@/helpers/navigation/prefetchGuards";
import { AccountDocument, PostDocument } from "@/indexer/generated";

/**
 * Prefetch before the click, not instead of it. Both helpers revalidate from
 * the server only when the previous warm result has aged out of the freshness
 * window, and mark the intent fresh when the response lands — so the click that
 * follows paints from a request that started milliseconds ago, not a page that
 * was loaded minutes ago.
 */
export const refreshPostIntent = (
  client: ApolloClient<object>,
  slug?: string | null
): void => {
  const intentKey = postIntentKey(slug);

  if (!slug || !intentKey || isIntentFresh(intentKey)) {
    return;
  }

  if (shouldSkipNetworkPrefetch()) {
    return;
  }

  runPrefetchOnce(`intent:${intentKey}`, () =>
    client
      .query({
        fetchPolicy: "network-only",
        query: PostDocument,
        variables: { request: { post: slug } }
      })
      .then(() => {
        markIntentFresh(intentKey);
      })
  );
};

export const refreshAccountIntent = (
  client: ApolloClient<object>,
  account: {
    address?: string | null;
    username?: { localName?: string | null } | null;
  }
): void => {
  const localName = account.username?.localName ?? null;
  const address = account.address ?? null;
  const intentKey = accountIntentKey(address, localName);

  if (!intentKey || isIntentFresh(intentKey)) {
    return;
  }

  if (shouldSkipNetworkPrefetch()) {
    return;
  }

  if (localName) {
    runPrefetchOnce(`intent:${intentKey}`, () =>
      client
        .query({
          fetchPolicy: "network-only",
          query: AccountDocument,
          variables: { request: { username: { localName } } }
        })
        .then(() => {
          markAccountIntentFresh(address, localName);
        })
    );
    return;
  }

  if (!address) {
    return;
  }

  runPrefetchOnce(`intent:${intentKey}`, () =>
    client
      .query({
        fetchPolicy: "network-only",
        query: AccountDocument,
        variables: { request: { address } }
      })
      .then(() => {
        markAccountIntentFresh(address, localName);
      })
  );
};
