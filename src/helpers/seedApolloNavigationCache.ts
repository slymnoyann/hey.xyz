import type { ApolloClient } from "@apollo/client";
import { isRepost } from "@/helpers/postHelpers";
import {
  AccountDocument,
  type AccountFragment,
  AccountFragmentDoc,
  type AnyPostFragment,
  PostDocument
} from "@/indexer/generated";
import type { AccountLike } from "@/types/lensFragments";

const isFullAccount = (account: AccountLike): account is AccountFragment =>
  "createdAt" in account;

/**
 * Feed/list posts use a lighter Account + metadata selection than `PostDocument`.
 * Writing those into the Post query cache triggers Apollo missing-field errors.
 * For navigation shells use `seedPostShell` / `warmPostNavigationIntent` (Zustand).
 */
const canSeedPostQueryCache = (post: AnyPostFragment): boolean => {
  const target = isRepost(post) ? post.repostOf : post;

  if (!target?.author) {
    return false;
  }

  return isFullAccount(target.author);
};

export const seedPostInApolloCache = (
  client: ApolloClient<object>,
  post: AnyPostFragment
): void => {
  if (!canSeedPostQueryCache(post)) {
    return;
  }

  try {
    const keys = new Set<string>();

    if (post.id) {
      keys.add(post.id);
    }

    if (post.slug) {
      keys.add(post.slug);
    }

    if (isRepost(post) && post.repostOf?.slug) {
      keys.add(post.repostOf.slug);
    }

    for (const key of keys) {
      client.writeQuery({
        data: { post },
        query: PostDocument,
        variables: { request: { post: key } }
      });
    }
  } catch {
    // Incomplete fragments must not break navigation.
  }
};

/**
 * Writes the account under the queries its profile will ask, ahead of a
 * navigation. The account comes from the cache, so nothing on screen changes,
 * and `broadcast: false` says so: each write had every mounted query compared
 * again, ~95 ms in the middle of a tap on a post.
 */
export const seedAccountInApolloCache = (
  client: ApolloClient<object>,
  account: AccountLike
): void => {
  if (!isFullAccount(account)) {
    return;
  }

  try {
    const cacheId = client.cache.identify(account);

    if (cacheId) {
      client.writeFragment({
        broadcast: false,
        data: account,
        fragment: AccountFragmentDoc,
        fragmentName: "Account",
        id: cacheId
      });
    }

    const localName = account.username?.localName;

    if (localName) {
      client.writeQuery({
        broadcast: false,
        data: { account },
        query: AccountDocument,
        variables: { request: { username: { localName } } }
      });
    }

    client.writeQuery({
      broadcast: false,
      data: { account },
      query: AccountDocument,
      variables: { request: { address: account.address } }
    });
  } catch {
    // Incomplete fragments must not break navigation.
  }
};

export const hasCachedAccountQuery = (
  client: ApolloClient<object>,
  account: {
    address?: string | null;
    username?: { localName?: string | null } | null;
  }
): boolean => {
  try {
    const localName = account.username?.localName;

    if (localName) {
      const byUsername = client.readQuery({
        query: AccountDocument,
        variables: { request: { username: { localName } } }
      });

      if (byUsername?.account) {
        return true;
      }
    }

    if (!account.address) {
      return false;
    }

    const byAddress = client.readQuery({
      query: AccountDocument,
      variables: { request: { address: account.address } }
    });

    return Boolean(byAddress?.account);
  } catch {
    return false;
  }
};

export const hasCachedPostQuery = (
  client: ApolloClient<object>,
  slug: string
): boolean => {
  if (!slug) {
    return false;
  }

  try {
    const data = client.readQuery({
      query: PostDocument,
      variables: { request: { post: slug } }
    });

    return Boolean(data?.post);
  } catch {
    return false;
  }
};
