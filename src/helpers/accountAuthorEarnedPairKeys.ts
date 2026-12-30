import { type Address, isAddress, type PublicClient } from "viem";
import type { AuthorSocialPaymentPublicationMeta } from "@/helpers/accountAuthorSocialPaymentPublications";
import {
  buildPostRuleAttributionPairKeys,
  readCombinedAuthorEarningsBreakdownMap,
  resolveWalletPublicationDisplayWei
} from "@/helpers/socialPaymentCombinedAuthorEarnings";
import { feedPostPairKey } from "@/helpers/socialPaymentFeeOnChainReads";

export type SocialPaymentPublicationKind =
  AuthorSocialPaymentPublicationMeta["kind"];

export type SocialPaymentPublicationEarningLine = {
  amountWei: bigint;
  kind: SocialPaymentPublicationKind;
  slug: string;
  timestamp: string;
};

export type AuthorSocialPaymentEarningsResult = {
  earnedPairKeys: ReadonlySet<string>;
  earningLines: SocialPaymentPublicationEarningLine[];
  totalWei: bigint;
};

const sortEarningLines = (
  lines: SocialPaymentPublicationEarningLine[]
): SocialPaymentPublicationEarningLine[] => {
  return lines.toSorted((a, b) => {
    if (a.amountWei !== b.amountWei) {
      return a.amountWei > b.amountWei ? -1 : 1;
    }

    return new Date(b.timestamp).valueOf() - new Date(a.timestamp).valueOf();
  });
};

const buildEarnedPairKeysFromPublicationMetas = (
  publicationMetas: AuthorSocialPaymentPublicationMeta[],
  displayWeiByPairKey: Map<string, bigint>
): ReadonlySet<string> => {
  const earnedPairKeys = new Set<string>();
  const countedPairs = new Set<string>();

  for (const meta of publicationMetas) {
    const pairKey = feedPostPairKey(meta.feedAddress, meta.postId);
    if (countedPairs.has(pairKey)) {
      continue;
    }
    countedPairs.add(pairKey);

    if ((displayWeiByPairKey.get(pairKey) ?? 0n) > 0n) {
      earnedPairKeys.add(pairKey);
    }
  }

  return earnedPairKeys;
};

export const resolveAuthorSocialPaymentEarnings = async (
  publicClient: PublicClient,
  accountAddress: string,
  publicationMetas: AuthorSocialPaymentPublicationMeta[]
): Promise<AuthorSocialPaymentEarningsResult> => {
  if (publicationMetas.length === 0 || !isAddress(accountAddress)) {
    return {
      earnedPairKeys: new Set<string>(),
      earningLines: [],
      totalWei: 0n
    };
  }

  const feedPostKeys = publicationMetas.map((meta) => ({
    feedAddress: meta.feedAddress,
    postId: meta.postId,
    threadRootPostId: meta.threadRootPostId
  }));
  const breakdownMap = await readCombinedAuthorEarningsBreakdownMap(
    publicClient,
    accountAddress as Address,
    feedPostKeys
  );
  const postRuleAttributedPairKeys = buildPostRuleAttributionPairKeys(
    publicationMetas,
    breakdownMap
  );

  const pending: SocialPaymentPublicationEarningLine[] = [];
  let totalWei = 0n;
  const countedPairs = new Set<string>();
  const displayWeiByPairKey = new Map<string, bigint>();

  for (const meta of publicationMetas) {
    const pairKey = feedPostPairKey(meta.feedAddress, meta.postId);
    if (countedPairs.has(pairKey)) {
      continue;
    }
    countedPairs.add(pairKey);

    const breakdown = breakdownMap.get(pairKey);
    if (!breakdown) {
      continue;
    }

    const displayWei = resolveWalletPublicationDisplayWei(
      meta,
      breakdown,
      postRuleAttributedPairKeys
    );
    displayWeiByPairKey.set(pairKey, displayWei);
    totalWei += displayWei;

    if (displayWei > 0n) {
      pending.push({
        amountWei: displayWei,
        kind: meta.kind,
        slug: meta.slug,
        timestamp: meta.timestamp
      });
    }
  }

  return {
    earnedPairKeys: buildEarnedPairKeysFromPublicationMetas(
      publicationMetas,
      displayWeiByPairKey
    ),
    earningLines: sortEarningLines(pending),
    totalWei
  };
};
