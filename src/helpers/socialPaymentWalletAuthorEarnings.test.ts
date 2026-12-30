import type { Address } from "viem";
import { describe, expect, it } from "vitest";
import {
  type AuthorSocialPaymentEarningsBreakdown,
  buildPostRuleAttributionPairKeys,
  resolveWalletPublicationDisplayWei,
  type WalletPublicationEarningsInput
} from "@/helpers/socialPaymentCombinedAuthorEarnings";
import { feedPostPairKey } from "@/helpers/socialPaymentFeeOnChainReads";

const FEED = "0x1111111111111111111111111111111111111111" as Address;
const ROOT_AUTHOR = "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const COMMENT_AUTHOR = "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";

const breakdown = (
  actionHubWei: bigint,
  postRuleWei: bigint
): AuthorSocialPaymentEarningsBreakdown => ({
  actionHubWei,
  postRuleWei,
  totalWei: actionHubWei + postRuleWei
});

const publication = (
  postId: bigint,
  options?: Partial<WalletPublicationEarningsInput>
): WalletPublicationEarningsInput => ({
  authorAddress: options?.authorAddress ?? ROOT_AUTHOR,
  feedAddress: FEED,
  postId,
  threadRootAuthorAddress: options?.threadRootAuthorAddress ?? ROOT_AUTHOR,
  threadRootPostId: options?.threadRootPostId ?? 1n,
  timestamp: options?.timestamp ?? "2026-06-15T12:00:00.000Z"
});

describe("buildPostRuleAttributionPairKeys", () => {
  it("attributes post rule once to the thread root publication", () => {
    const root = publication(1n, { threadRootPostId: 1n });
    const comment = publication(2n, {
      authorAddress: ROOT_AUTHOR,
      threadRootPostId: 1n,
      timestamp: "2026-06-15T13:00:00.000Z"
    });
    const breakdownMap = new Map<string, AuthorSocialPaymentEarningsBreakdown>([
      [feedPostPairKey(FEED, 1n), breakdown(1n, 10n)],
      [feedPostPairKey(FEED, 2n), breakdown(2n, 10n)]
    ]);

    const attributed = buildPostRuleAttributionPairKeys(
      [root, comment],
      breakdownMap
    );

    expect(attributed).toEqual(new Set([feedPostPairKey(FEED, 1n)]));
  });

  it("attributes post rule to one non-root publication in a thread", () => {
    const firstComment = publication(2n, {
      authorAddress: COMMENT_AUTHOR,
      threadRootAuthorAddress: ROOT_AUTHOR,
      threadRootPostId: 1n,
      timestamp: "2026-06-15T12:00:00.000Z"
    });
    const secondComment = publication(3n, {
      authorAddress: COMMENT_AUTHOR,
      threadRootAuthorAddress: ROOT_AUTHOR,
      threadRootPostId: 1n,
      timestamp: "2026-06-15T13:00:00.000Z"
    });
    const breakdownMap = new Map<string, AuthorSocialPaymentEarningsBreakdown>([
      [feedPostPairKey(FEED, 2n), breakdown(1n, 10n)],
      [feedPostPairKey(FEED, 3n), breakdown(5n, 10n)]
    ]);

    const attributed = buildPostRuleAttributionPairKeys(
      [firstComment, secondComment],
      breakdownMap
    );

    expect(attributed).toEqual(new Set([feedPostPairKey(FEED, 3n)]));
  });
});

describe("resolveWalletPublicationDisplayWei", () => {
  it("excludes post rule when the publication is not attributed", () => {
    const attributed = new Set([feedPostPairKey(FEED, 1n)]);
    const rootDisplay = resolveWalletPublicationDisplayWei(
      publication(1n),
      breakdown(1n, 10n),
      attributed
    );
    const commentDisplay = resolveWalletPublicationDisplayWei(
      publication(2n, { threadRootPostId: 1n }),
      breakdown(2n, 10n),
      attributed
    );

    expect(rootDisplay).toBe(11n);
    expect(commentDisplay).toBe(2n);
  });
});
