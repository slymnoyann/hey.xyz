import type { Address, PublicClient } from "viem";
import {
  type AuthorSocialPaymentEarningsBreakdown,
  isThreadRootPostForEarnings,
  resolveAuthorSocialPaymentDisplayWei,
  resolveThreadRootPostIdForEarnings,
  shouldIncludePostRuleInEarningsDisplay
} from "@/helpers/socialPaymentEarningsPostHelpers";
import {
  authorEarningsWeiMapForFeedPostKeys,
  feedPostPairKey
} from "@/helpers/socialPaymentFeeOnChainReads";
import {
  postRuleAuthorEarningsLookupKey,
  readPostRuleAuthorEarningsMap
} from "@/helpers/socialPaymentPostRuleLogSync";

export type { AuthorSocialPaymentEarningsBreakdown };
export {
  isThreadRootPostForEarnings,
  resolveAuthorSocialPaymentDisplayWei,
  resolveThreadRootPostIdForEarnings,
  shouldIncludePostRuleInEarningsDisplay
};

export interface CombinedAuthorEarningsKey {
  feedAddress: Address;
  payoutAuthor: Address;
  postId: bigint;
  threadRootPostId: bigint;
}

interface CombinedAuthorEarningsPostInput {
  feedAddress: Address;
  postId: bigint;
  threadRootPostId: bigint;
}

const postRuleEarningsThreadKey = (
  feedAddress: Address,
  threadRootPostId: bigint,
  payoutAuthor: Address
): string =>
  `${feedAddress.toLowerCase()}|${threadRootPostId.toString()}|${payoutAuthor.toLowerCase()}`;

export interface WalletPublicationEarningsInput {
  authorAddress: string;
  feedAddress: Address;
  postId: bigint;
  threadRootAuthorAddress: string | null;
  threadRootPostId: bigint;
  timestamp: string;
}

export const buildPostRuleAttributionPairKeys = (
  publications: WalletPublicationEarningsInput[],
  breakdownByPairKey: Map<string, AuthorSocialPaymentEarningsBreakdown>
): Set<string> => {
  const attributed = new Set<string>();
  const byThread = new Map<string, WalletPublicationEarningsInput[]>();

  for (const publication of publications) {
    const pairKey = feedPostPairKey(
      publication.feedAddress,
      publication.postId
    );
    const breakdown = breakdownByPairKey.get(pairKey);
    if (!breakdown || breakdown.postRuleWei === 0n) {
      continue;
    }

    const threadKey = `${publication.feedAddress.toLowerCase()}:${publication.threadRootPostId.toString()}`;
    const threadPublications = byThread.get(threadKey) ?? [];
    threadPublications.push(publication);
    byThread.set(threadKey, threadPublications);
  }

  for (const threadPublications of byThread.values()) {
    const uniqueByPairKey = new Map<string, WalletPublicationEarningsInput>();
    for (const publication of threadPublications) {
      const pairKey = feedPostPairKey(
        publication.feedAddress,
        publication.postId
      );
      if (!uniqueByPairKey.has(pairKey)) {
        uniqueByPairKey.set(pairKey, publication);
      }
    }
    const uniquePublications = [...uniqueByPairKey.values()];

    const rootPublication = uniquePublications.find(
      (publication) => publication.postId === publication.threadRootPostId
    );
    if (rootPublication) {
      attributed.add(
        feedPostPairKey(rootPublication.feedAddress, rootPublication.postId)
      );
      continue;
    }

    const candidates = uniquePublications.filter((publication) =>
      shouldIncludePostRuleInEarningsDisplay(
        {
          author: { address: publication.authorAddress },
          id: publication.postId,
          root: { id: publication.threadRootPostId }
        },
        publication.threadRootAuthorAddress
      )
    );

    if (candidates.length === 0) {
      continue;
    }

    const attributedPublication = candidates.reduce((best, current) => {
      const bestPairKey = feedPostPairKey(best.feedAddress, best.postId);
      const currentPairKey = feedPostPairKey(
        current.feedAddress,
        current.postId
      );
      const bestActionHub =
        breakdownByPairKey.get(bestPairKey)?.actionHubWei ?? 0n;
      const currentActionHub =
        breakdownByPairKey.get(currentPairKey)?.actionHubWei ?? 0n;

      if (currentActionHub > bestActionHub) {
        return current;
      }
      if (currentActionHub < bestActionHub) {
        return best;
      }

      return new Date(current.timestamp).valueOf() <
        new Date(best.timestamp).valueOf()
        ? current
        : best;
    });

    attributed.add(
      feedPostPairKey(
        attributedPublication.feedAddress,
        attributedPublication.postId
      )
    );
  }

  return attributed;
};

export const resolveWalletPublicationDisplayWei = (
  publication: WalletPublicationEarningsInput,
  breakdown: AuthorSocialPaymentEarningsBreakdown,
  postRuleAttributedPairKeys: Set<string>
): bigint => {
  const pairKey = feedPostPairKey(publication.feedAddress, publication.postId);
  const postRuleWei = postRuleAttributedPairKeys.has(pairKey)
    ? breakdown.postRuleWei
    : 0n;

  return breakdown.actionHubWei + postRuleWei;
};

const buildAuthorEarningsBreakdownMapFromPrefetched = (
  payoutAuthor: Address,
  keys: CombinedAuthorEarningsPostInput[],
  actionHubMap: Map<string, bigint>,
  postRuleEarningsMap: Map<string, bigint>
): Map<string, AuthorSocialPaymentEarningsBreakdown> => {
  const merged = new Map<string, AuthorSocialPaymentEarningsBreakdown>();
  const seenPairKeys = new Set<string>();
  const threadKeysForPostRule = new Set<string>();

  for (const key of keys) {
    const pairKey = feedPostPairKey(key.feedAddress, key.postId);
    if (seenPairKeys.has(pairKey)) {
      continue;
    }
    seenPairKeys.add(pairKey);

    threadKeysForPostRule.add(
      postRuleEarningsThreadKey(
        key.feedAddress,
        key.threadRootPostId,
        payoutAuthor
      )
    );

    const actionHubWei = actionHubMap.get(pairKey) ?? 0n;
    merged.set(pairKey, {
      actionHubWei,
      postRuleWei: 0n,
      totalWei: actionHubWei
    });
  }

  const postRuleByThreadKey = new Map<string, bigint>();

  for (const threadKey of threadKeysForPostRule) {
    const [feedAddress, threadRootPostId] = threadKey.split("|");
    const postRuleWei =
      postRuleEarningsMap.get(
        postRuleAuthorEarningsLookupKey(
          payoutAuthor,
          feedAddress as Address,
          BigInt(threadRootPostId)
        )
      ) ?? 0n;
    postRuleByThreadKey.set(threadKey, postRuleWei);
  }

  for (const key of keys) {
    const pairKey = feedPostPairKey(key.feedAddress, key.postId);
    const current = merged.get(pairKey);

    if (!current) {
      continue;
    }

    const postRuleWei =
      postRuleByThreadKey.get(
        postRuleEarningsThreadKey(
          key.feedAddress,
          key.threadRootPostId,
          payoutAuthor
        )
      ) ?? 0n;

    merged.set(pairKey, {
      actionHubWei: current.actionHubWei,
      postRuleWei,
      totalWei: current.actionHubWei + postRuleWei
    });
  }

  return merged;
};

export const readCombinedAuthorEarningsBreakdownMap = async (
  client: PublicClient,
  payoutAuthor: Address,
  keys: CombinedAuthorEarningsPostInput[]
): Promise<Map<string, AuthorSocialPaymentEarningsBreakdown>> => {
  const [actionHubMap, postRuleEarningsMap] = await Promise.all([
    authorEarningsWeiMapForFeedPostKeys(
      client,
      keys.map((key) => ({
        feedAddress: key.feedAddress,
        postId: key.postId
      }))
    ),
    readPostRuleAuthorEarningsMap(
      client,
      payoutAuthor,
      keys.map((key) => key.threadRootPostId)
    )
  ]);

  return buildAuthorEarningsBreakdownMapFromPrefetched(
    payoutAuthor,
    keys,
    actionHubMap,
    postRuleEarningsMap
  );
};
