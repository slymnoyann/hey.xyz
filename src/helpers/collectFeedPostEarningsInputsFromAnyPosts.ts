import { type Address, isAddress } from "viem";
import buildCommentAncestorChainTopToBottom from "@/helpers/buildCommentAncestorChain";
import { resolveThreadRootPostIdForEarnings } from "@/helpers/socialPaymentEarningsPostHelpers";
import { feedPostPairKey } from "@/helpers/socialPaymentFeeOnChainReads";
import type { AnyPostFragment } from "@/indexer/generated";

interface FeedPostEarningsInput {
  authorAddress: string;
  feedAddress: Address;
  postId: bigint;
  threadRootAuthorAddress: string | null;
  threadRootPostId: bigint;
  timestamp: string;
}

export const collectFeedPostEarningsInputsFromAnyPosts = (
  posts: readonly AnyPostFragment[]
): FeedPostEarningsInput[] => {
  const seenPairKeys = new Set<string>();
  const collected: FeedPostEarningsInput[] = [];

  for (const post of posts) {
    if (post.__typename !== "Post") {
      continue;
    }

    const feedAddress = post.feed?.address;
    if (typeof feedAddress !== "string" || !isAddress(feedAddress)) {
      continue;
    }

    const authorAddress = post.author?.address;
    if (typeof authorAddress !== "string" || authorAddress.length === 0) {
      continue;
    }

    const postId = BigInt(String(post.id));
    const pairKey = feedPostPairKey(feedAddress as Address, postId);

    if (seenPairKeys.has(pairKey)) {
      continue;
    }

    seenPairKeys.add(pairKey);

    const threadRootPostId = resolveThreadRootPostIdForEarnings({
      id: post.id,
      root: post.root
    });
    const isThreadRoot = postId === threadRootPostId;

    const ancestors = buildCommentAncestorChainTopToBottom(post);
    const rootAuthorAddress = ancestors[0]?.author?.address;

    collected.push({
      authorAddress,
      feedAddress: feedAddress as Address,
      postId,
      threadRootAuthorAddress: isThreadRoot
        ? authorAddress
        : typeof rootAuthorAddress === "string"
          ? rootAuthorAddress
          : null,
      threadRootPostId,
      timestamp: String(post.timestamp)
    });
  }

  return collected;
};

export const fingerprintFeedPostEarningsInputs = (
  inputs: readonly FeedPostEarningsInput[]
): string => {
  if (inputs.length === 0) {
    return "0";
  }

  const sorted = inputs.toSorted((left, right) =>
    feedPostPairKey(left.feedAddress, left.postId).localeCompare(
      feedPostPairKey(right.feedAddress, right.postId)
    )
  );

  let hash = 0;

  for (const input of sorted) {
    const signature = `${input.authorAddress}:${input.feedAddress}:${input.postId}`;
    for (let index = 0; index < signature.length; index += 1) {
      hash = Math.imul(31, hash) + signature.charCodeAt(index);
    }
  }

  return `${inputs.length}:${hash}`;
};
