import {
  type Address,
  decodeAbiParameters,
  type Hex,
  isAddress,
  type TransactionReceipt
} from "viem";
import { CONTRACTS } from "@/data/contracts";

/** Hey app `PostCreated`-style stamp emitted on successful Hey publishes. */
export const HEY_APP_POST_PUBLISHED_TOPIC0 =
  "0x1c21e17b8925986346048fcc7654a7dc925f8c9b959d98d1916aa29407e40be4" as const;

/** Auxiliary publish log carrying the target feed address (indexed topic). */
export const HEY_PUBLISH_FEED_REFERENCE_TOPIC0 =
  "0x4230fd55011f2851c394d197883071c1ebc866b91f42deab34177cb333f75097" as const;

/**
 * Lens Feed `PostCreated` (topic1 = postId, topic2 = author). Every Lens feed
 * emits it, reposts included. The Hey app stamp above is not emitted for a
 * repost, so without this the repost's id was never known from its receipt:
 * no receipt stub, no lookup by id, no fee backup while the indexer lagged.
 */
export const LENS_FEED_POST_CREATED_TOPIC0 =
  "0xa33bf818735e28b303128a6cb5401d6a453a469902b146e1b7f6fc02f375fb74" as const;

const readUint256Topic = (topic: Hex | undefined): string | null => {
  if (!topic || !/^0x[0-9a-fA-F]{64}$/.test(topic)) {
    return null;
  }

  const value = BigInt(topic);

  return value > 0n ? value.toString() : null;
};

export interface PublishReceiptMetadata {
  feedAddress: Address | null;
  postId: string | null;
}

const readAddressTopic = (topic: Hex | undefined): Address | null => {
  if (!topic || topic.length < 42) {
    return null;
  }

  const candidate = `0x${topic.slice(-40)}`.toLowerCase();

  if (!isAddress(candidate)) {
    return null;
  }

  return candidate as Address;
};

export const extractPostIdFromPublishReceipt = (
  receipt: Pick<TransactionReceipt, "logs">
): string | null => extractPublishMetadataFromReceipt(receipt).postId;

export const extractPublishMetadataFromReceipt = (
  receipt: Pick<TransactionReceipt, "logs">
): PublishReceiptMetadata => {
  let postId: string | null = null;
  let feedAddress: Address | null = null;
  let lensFeedPostId: string | null = null;

  for (const log of receipt.logs) {
    if (
      !lensFeedPostId &&
      log.topics[0]?.toLowerCase() === LENS_FEED_POST_CREATED_TOPIC0
    ) {
      lensFeedPostId = readUint256Topic(log.topics[1]);
    }

    if (
      !feedAddress &&
      log.topics[0]?.toLowerCase() ===
        HEY_PUBLISH_FEED_REFERENCE_TOPIC0.toLowerCase()
    ) {
      feedAddress = readAddressTopic(log.topics[1]);
    }

    if (postId) {
      continue;
    }

    if (log.address.toLowerCase() !== CONTRACTS.app.toLowerCase()) {
      continue;
    }

    if (
      log.topics[0]?.toLowerCase() !==
      HEY_APP_POST_PUBLISHED_TOPIC0.toLowerCase()
    ) {
      continue;
    }

    if (!log.data || log.data.length < 66) {
      continue;
    }

    try {
      const [parsedPostId] = decodeAbiParameters(
        [{ type: "uint256" }],
        log.data as Hex
      );

      if (parsedPostId > 0n) {
        postId = parsedPostId.toString();
      }
    } catch {}
  }

  // The Hey stamp wins when present; the Lens feed event covers the rest.
  return { feedAddress, postId: postId ?? lensFeedPostId };
};
