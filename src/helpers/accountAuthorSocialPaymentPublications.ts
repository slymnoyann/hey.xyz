import type { ApolloClient } from "@apollo/client";
import { type Address, isAddress } from "viem";
import { HEY_ONLY_APPS_POST_FILTER } from "@/data/constants";
import { resolveThreadRootPostIdForEarnings } from "@/helpers/socialPaymentEarningsPostHelpers";
import {
  PageSize,
  PostsAuthorFeedKeysDocument,
  type PostsAuthorFeedKeysQuery,
  PostType
} from "@/indexer/generated";

const MAX_AUTHOR_SOCIAL_PAYMENT_KEY_PAGES = 80;

/** Wallet “by publication” earnings scan budget (indexer pages). */
export const WALLET_AUTHOR_SOCIAL_PAYMENT_KEY_MAX_PAGES = 10;

type AuthorSocialPaymentPublicationKind =
  | "comment"
  | "post"
  | "quote"
  | "repost";

export type AuthorSocialPaymentPublicationMeta = {
  authorAddress: string;
  feedAddress: Address;
  kind: AuthorSocialPaymentPublicationKind;
  postId: bigint;
  slug: string;
  threadRootAuthorAddress: string | null;
  threadRootPostId: bigint;
  timestamp: string;
};

export const fingerprintAuthorSocialPaymentFeedPostKeys = (
  keys: Array<{ feedAddress: Address; postId: bigint }>
): string => {
  if (keys.length === 0) {
    return "0";
  }

  let h = 0;
  for (const key of keys) {
    const s = `${key.feedAddress}:${key.postId}`;
    for (let i = 0; i < s.length; i++) {
      h = Math.imul(31, h) + s.charCodeAt(i);
    }
  }

  return `${keys.length}:${h}`;
};

const appendAuthorSocialPaymentPublicationMetasFromPage = (
  items: PostsAuthorFeedKeysQuery["posts"]["items"],
  accountAddress: string,
  dedupe: Set<string>,
  collected: AuthorSocialPaymentPublicationMeta[]
) => {
  for (const item of items) {
    if (item.__typename === "Post") {
      const addr = item.feed?.address;
      if (typeof addr !== "string" || !isAddress(addr)) {
        continue;
      }

      const kid = `${addr}:${String(item.id)}`;
      if (dedupe.has(kid)) {
        continue;
      }
      dedupe.add(kid);

      let kind: AuthorSocialPaymentPublicationKind = "post";
      if (item.commentOn) {
        kind = "comment";
      } else if (item.quoteOf) {
        kind = "quote";
      }

      const authorAddress = item.author?.address;
      if (typeof authorAddress !== "string" || authorAddress.length === 0) {
        continue;
      }

      const threadRootPostId = resolveThreadRootPostIdForEarnings({
        id: item.id,
        root: item.root
      });
      const isThreadRoot = BigInt(String(item.id)) === threadRootPostId;
      const threadRootAuthorAddress = isThreadRoot
        ? authorAddress
        : (item.root?.author?.address ?? null);

      collected.push({
        authorAddress,
        feedAddress: addr as Address,
        kind,
        postId: BigInt(String(item.id)),
        slug: String(item.slug),
        threadRootAuthorAddress,
        threadRootPostId,
        timestamp: String(item.timestamp)
      });
      continue;
    }

    if (item.__typename === "Repost") {
      const addr = item.repostOf?.feed?.address;
      if (typeof addr !== "string" || !isAddress(addr)) {
        continue;
      }

      const kid = `${addr}:${String(item.id)}`;
      if (dedupe.has(kid)) {
        continue;
      }
      dedupe.add(kid);

      const authorAddress = accountAddress;

      collected.push({
        authorAddress,
        feedAddress: addr as Address,
        kind: "repost",
        postId: BigInt(String(item.id)),
        slug: String(item.slug),
        threadRootAuthorAddress: authorAddress,
        threadRootPostId: BigInt(String(item.id)),
        timestamp: String(item.timestamp)
      });
    }
  }
};

export const fetchAuthorSocialPaymentPublicationMetas = async (
  client: ApolloClient<unknown>,
  accountAddress: string,
  options?: { maxPages?: number }
): Promise<AuthorSocialPaymentPublicationMeta[]> => {
  const maxPages = options?.maxPages ?? MAX_AUTHOR_SOCIAL_PAYMENT_KEY_PAGES;
  const dedupe = new Set<string>();
  const collected: AuthorSocialPaymentPublicationMeta[] = [];
  let cursor: string | undefined;
  let pages = 0;

  const requestBase = {
    filter: {
      ...HEY_ONLY_APPS_POST_FILTER,
      authors: [accountAddress],
      postTypes: [
        PostType.Root,
        PostType.Comment,
        PostType.Repost,
        PostType.Quote
      ]
    },
    pageSize: PageSize.Fifty
  };

  while (pages < maxPages) {
    const { data } = await client.query({
      fetchPolicy: "network-only",
      query: PostsAuthorFeedKeysDocument,
      variables: {
        request: cursor === undefined ? requestBase : { ...requestBase, cursor }
      }
    });

    const items = data.posts?.items ?? [];
    appendAuthorSocialPaymentPublicationMetasFromPage(
      items,
      accountAddress,
      dedupe,
      collected
    );

    const next = data.posts?.pageInfo?.next;
    if (!next) {
      break;
    }

    cursor = next;
    pages += 1;
  }

  return collected;
};
