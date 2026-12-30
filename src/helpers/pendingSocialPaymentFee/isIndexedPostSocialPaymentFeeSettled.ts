import type { QueryClient } from "@tanstack/react-query";
import type { Address, PublicClient } from "viem";
import { isAddress } from "viem";
import type { SocialPaymentActionType } from "@/helpers/socialPaymentActionTypes";
import {
  getIndexedSocialPaymentActionExecution,
  getSocialPaymentFeeGateContextFromPost,
  inferSocialPaymentFeeKindFromAnyPost,
  isSocialPaymentFeeGateSettled,
  tryPublicationIdToBigInt
} from "@/helpers/socialPaymentFeeOnChainReads";
import type { FetchSocialPaymentFeedGateDataCachedOptions } from "@/helpers/socialPaymentOnChainFeedGate";
import { fetchSocialPaymentFeedGateDataCached } from "@/helpers/socialPaymentOnChainFeedGate";
import type { PostFragment, PostQuery } from "@/indexer/generated";

type IndexedPost = NonNullable<PostQuery["post"]>;

interface IsIndexedPostSocialPaymentFeeSettledOptions {
  action: SocialPaymentActionType;
  fetchOptions?: FetchSocialPaymentFeedGateDataCachedOptions;
  indexedPost: IndexedPost;
  publicClient: PublicClient;
  queryClient: QueryClient;
}

export const isIndexedPostSocialPaymentFeeSettled = async ({
  action,
  fetchOptions,
  indexedPost,
  publicClient,
  queryClient
}: IsIndexedPostSocialPaymentFeeSettledOptions): Promise<boolean> => {
  const executingPublicationId = tryPublicationIdToBigInt(indexedPost.id);

  if (executingPublicationId === null) {
    return false;
  }

  const postForGate =
    indexedPost.__typename === "Post" || indexedPost.__typename === "Repost"
      ? indexedPost
      : null;

  if (!postForGate) {
    return false;
  }

  const gateContext = getSocialPaymentFeeGateContextFromPost(
    postForGate as PostFragment,
    executingPublicationId,
    action
  );

  if (!gateContext) {
    return false;
  }

  const earningsKeys = gateContext.settlementPostIds.map((postId) => ({
    feedAddress: gateContext.feedAddress,
    postId
  }));

  const { hubExecutedPostIds, settlementMap } =
    await fetchSocialPaymentFeedGateDataCached(
      queryClient,
      publicClient,
      {
        earningsKeys,
        premiumAddresses: []
      },
      fetchOptions
    );

  return isSocialPaymentFeeGateSettled(
    inferSocialPaymentFeeKindFromAnyPost(postForGate) ?? action,
    settlementMap,
    hubExecutedPostIds,
    gateContext.feedAddress as Address,
    gateContext.settlementPostIds,
    {
      indexedActionExecuted: getIndexedSocialPaymentActionExecution(
        postForGate as PostFragment
      )
    }
  );
};

export const resolveFeedAddressFromIndexedPost = (
  indexedPost: IndexedPost
): Address | undefined => {
  if (indexedPost.__typename === "Post") {
    const addr = indexedPost.feed?.address;
    return typeof addr === "string" && isAddress(addr)
      ? (addr as Address)
      : undefined;
  }

  if (indexedPost.__typename === "Repost") {
    const addr = indexedPost.repostOf.feed?.address;
    return typeof addr === "string" && isAddress(addr)
      ? (addr as Address)
      : undefined;
  }

  return undefined;
};

export default isIndexedPostSocialPaymentFeeSettled;
