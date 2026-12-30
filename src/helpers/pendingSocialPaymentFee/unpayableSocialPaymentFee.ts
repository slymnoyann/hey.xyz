import type { Address, Hex, PublicClient } from "viem";

/**
 * Lens core `Errors.DoesNotExist()` — the feed throws it for any post id it does
 * not know (deleted or never created in that feed).
 */
const LENS_DOES_NOT_EXIST_SELECTOR = "0xb0ce7591";

const UNPAYABLE_LOG = "[Hey SocialPayment: unpayable fee]";

/**
 * `SocialPaymentActionUpgradeable._canonicalPayoutPostId` pays the thread root:
 * `feed.getPost(postId).rootPostId`, or the quoted post's root when the post is
 * its own root. It then reads `getPostAuthor(root)` — which reverts with
 * `DoesNotExist()` once that root has been deleted, making the fee unpayable
 * forever (no calldata can change it).
 */
const FEED_POST_READ_ABI = [
  {
    inputs: [{ name: "postId", type: "uint256" }],
    name: "getPostAuthor",
    outputs: [{ name: "", type: "address" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [{ name: "postId", type: "uint256" }],
    name: "getPost",
    outputs: [
      {
        components: [
          { name: "author", type: "address" },
          { name: "authorPostSequentialId", type: "uint256" },
          { name: "postSequentialId", type: "uint256" },
          { name: "contentURI", type: "string" },
          { name: "rootPostId", type: "uint256" },
          { name: "repostedPostId", type: "uint256" },
          { name: "quotedPostId", type: "uint256" },
          { name: "repliedPostId", type: "uint256" },
          { name: "creationTimestamp", type: "uint80" },
          { name: "creationSource", type: "address" },
          { name: "lastUpdatedTimestamp", type: "uint80" },
          { name: "lastUpdateSource", type: "address" },
          { name: "isDeleted", type: "bool" }
        ],
        name: "",
        type: "tuple"
      }
    ],
    stateMutability: "view",
    type: "function"
  }
] as const;

export type SocialPaymentFeeUnpayableReason = "post_tree_missing";

interface FeedPostSnapshot {
  quotedPostId: bigint;
  rootPostId: bigint;
}

interface FeedReadInput {
  feedAddress: Address;
  postId: bigint;
  publicClient: PublicClient;
}

/** Walks `cause` up to six links so wrapped viem errors still expose the revert payload. */
const extractRevertData = (error: unknown): Hex | null => {
  let current: unknown = error;

  for (let depth = 0; depth < 6; depth++) {
    if (current === null || typeof current !== "object") {
      return null;
    }

    const data = (current as { data?: unknown }).data;

    if (typeof data === "string" && data.startsWith("0x")) {
      return data as Hex;
    }

    current = (current as { cause?: unknown }).cause;
  }

  return null;
};

export const isLensDoesNotExistRevert = (error: unknown): boolean =>
  extractRevertData(error)
    ?.toLowerCase()
    .startsWith(LENS_DOES_NOT_EXIST_SELECTOR) ?? false;

const readFeedPostOrNull = async (
  input: FeedReadInput
): Promise<FeedPostSnapshot | null> => {
  try {
    const post = await input.publicClient.readContract({
      abi: FEED_POST_READ_ABI,
      address: input.feedAddress,
      args: [input.postId],
      functionName: "getPost"
    });

    return { quotedPostId: post.quotedPostId, rootPostId: post.rootPostId };
  } catch (error) {
    if (isLensDoesNotExistRevert(error)) {
      return null;
    }

    throw error;
  }
};

const readFeedPostAuthorOrNull = async (
  input: FeedReadInput
): Promise<Address | null> => {
  try {
    return await input.publicClient.readContract({
      abi: FEED_POST_READ_ABI,
      address: input.feedAddress,
      args: [input.postId],
      functionName: "getPostAuthor"
    });
  } catch (error) {
    if (isLensDoesNotExistRevert(error)) {
      return null;
    }

    throw error;
  }
};

/**
 * Read-only pre-flight: returns a reason when the fee can never settle on the
 * current module implementation, or `null` when the batch should proceed.
 *
 * Never throws: any inconclusive read (RPC hiccup, unexpected revert) falls back
 * to `null` so the existing send path and its retry logic stay untouched.
 */
export const readSocialPaymentFeeUnpayableReason = async (input: {
  feedAddress: Address;
  publicClient: PublicClient;
  publicationId: bigint;
}): Promise<SocialPaymentFeeUnpayableReason | null> => {
  try {
    const executingPost = await readFeedPostOrNull({
      feedAddress: input.feedAddress,
      postId: input.publicationId,
      publicClient: input.publicClient
    });

    if (executingPost === null) {
      console.info(`${UNPAYABLE_LOG} publication is not in its feed`, {
        feedAddress: input.feedAddress,
        publicationId: input.publicationId.toString()
      });
      return "post_tree_missing";
    }

    let payoutPostId = executingPost.rootPostId;

    if (
      payoutPostId === input.publicationId &&
      executingPost.quotedPostId !== 0n
    ) {
      const quotedPost = await readFeedPostOrNull({
        feedAddress: input.feedAddress,
        postId: executingPost.quotedPostId,
        publicClient: input.publicClient
      });

      if (quotedPost === null) {
        console.info(`${UNPAYABLE_LOG} quoted post is not in its feed`, {
          feedAddress: input.feedAddress,
          publicationId: input.publicationId.toString(),
          quotedPostId: executingPost.quotedPostId.toString()
        });
        return "post_tree_missing";
      }

      payoutPostId = quotedPost.rootPostId;
    }

    if (payoutPostId === 0n || payoutPostId === input.publicationId) {
      return null;
    }

    const payoutAuthor = await readFeedPostAuthorOrNull({
      feedAddress: input.feedAddress,
      postId: payoutPostId,
      publicClient: input.publicClient
    });

    if (payoutAuthor !== null) {
      return null;
    }

    console.info(`${UNPAYABLE_LOG} canonical payout post is missing on-chain`, {
      feedAddress: input.feedAddress,
      payoutPostId: payoutPostId.toString(),
      publicationId: input.publicationId.toString()
    });

    return "post_tree_missing";
  } catch (error) {
    console.warn(`${UNPAYABLE_LOG} pre-flight check inconclusive`, {
      error: error instanceof Error ? error.message : String(error),
      feedAddress: input.feedAddress,
      publicationId: input.publicationId.toString()
    });

    return null;
  }
};
