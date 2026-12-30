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
import { preloadRouteChunkForPath } from "@/helpers/preloadRouteChunkForPath";
import { preloadViewAccountChunk } from "@/helpers/preloadViewAccountChunk";
import { preloadViewPostChunk } from "@/helpers/preloadViewPostChunk";
import {
  hasCachedAccountQuery,
  hasCachedPostQuery,
  seedAccountInApolloCache
} from "@/helpers/seedApolloNavigationCache";
import { AccountDocument, PostDocument } from "@/indexer/generated";
import type { AccountLike } from "@/types/lensFragments";

export { runPrefetchOnce, shouldSkipNetworkPrefetch };

const prefetchPostBySlug = (
  client: ApolloClient<object>,
  slug: string
): void => {
  if (!slug) {
    return;
  }

  const intentKey = postIntentKey(slug);

  if (hasCachedPostQuery(client, slug) || isIntentFresh(intentKey)) {
    return;
  }

  runPrefetchOnce(`post:${slug}`, () =>
    client
      .query({
        fetchPolicy: "cache-first",
        query: PostDocument,
        variables: { request: { post: slug } }
      })
      .then(() => {
        markIntentFresh(intentKey);
      })
  );
};

const prefetchAccountByPath = (
  client: ApolloClient<object>,
  href: string
): void => {
  if (href.startsWith("/u/")) {
    const localName = href.slice("/u/".length).split("/")[0];

    if (!localName) {
      return;
    }

    if (
      hasCachedAccountQuery(client, {
        username: { localName }
      })
    ) {
      return;
    }

    const intentKey = accountIntentKey(null, localName);

    if (isIntentFresh(intentKey)) {
      return;
    }

    runPrefetchOnce(`account:u:${localName}`, () =>
      client
        .query({
          fetchPolicy: "cache-first",
          query: AccountDocument,
          variables: { request: { username: { localName } } }
        })
        .then(() => {
          markIntentFresh(intentKey);
        })
    );

    return;
  }

  if (href.startsWith("/account/")) {
    const address = href.slice("/account/".length).split(/[/?#]/)[0];

    if (!address) {
      return;
    }

    if (hasCachedAccountQuery(client, { address })) {
      return;
    }

    const intentKey = accountIntentKey(address);

    if (isIntentFresh(intentKey)) {
      return;
    }

    runPrefetchOnce(`account:a:${address}`, () =>
      client
        .query({
          fetchPolicy: "cache-first",
          query: AccountDocument,
          variables: { request: { address } }
        })
        .then(() => {
          markIntentFresh(intentKey);
        })
    );
  }
};

export const prefetchNavigationTarget = (
  client: ApolloClient<object>,
  href: string | null | undefined
): void => {
  if (!href) {
    return;
  }

  if (shouldSkipNetworkPrefetch()) {
    return;
  }

  if (href.startsWith("/posts/")) {
    const slug = href.slice("/posts/".length).split(/[/?#]/)[0];
    preloadViewPostChunk();
    prefetchPostBySlug(client, slug);
    return;
  }

  if (href.startsWith("/u/") || href.startsWith("/account/")) {
    preloadViewAccountChunk();
  }

  // Route code never ages — safe on hover, unlike the data above.
  preloadRouteChunkForPath(href);

  prefetchAccountByPath(client, href);
};

export const prefetchAccount = (
  client: ApolloClient<object>,
  account: AccountLike
): void => {
  // Seeding is local cache work — always worth doing for instant navigation.
  seedAccountInApolloCache(client, account);

  if (shouldSkipNetworkPrefetch()) {
    return;
  }

  preloadViewAccountChunk();

  if (hasCachedAccountQuery(client, account)) {
    return;
  }

  const localName = account.username?.localName;
  const intentKey = accountIntentKey(account.address, localName);

  if (isIntentFresh(intentKey)) {
    return;
  }

  if (localName) {
    runPrefetchOnce(`account:u:${localName}`, () =>
      client
        .query({
          fetchPolicy: "cache-first",
          query: AccountDocument,
          variables: { request: { username: { localName } } }
        })
        .then(() => {
          markAccountIntentFresh(account.address, localName);
        })
    );
    return;
  }

  runPrefetchOnce(`account:a:${account.address}`, () =>
    client
      .query({
        fetchPolicy: "cache-first",
        query: AccountDocument,
        variables: { request: { address: account.address } }
      })
      .then(() => {
        markAccountIntentFresh(account.address, localName);
      })
  );
};
