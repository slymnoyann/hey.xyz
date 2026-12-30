import { describe, expect, it } from "vitest";
import { HEY_TREASURY } from "@/data/constants";
import {
  migratePendingFeeForIndexedPublication,
  resolveCanonicalPublicationIdForFee,
  resolveOriginalAuthorForFeeBatch,
  syncPendingFeeRecordToCanonicalPostId
} from "@/helpers/pendingSocialPaymentFee/fetchIndexedPostForFeeResume";
import { SocialPaymentActionType } from "@/helpers/socialPaymentAction";
import type { IndexedPublicationForSocialPaymentFee } from "@/hooks/useSocialPaymentFeeAfterIndexedPost";
import { pendingSocialPaymentFeeStore } from "@/store/persisted/usePendingSocialPaymentFeeStore";

const ROOT = "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const COMMENT_AUTHOR = "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";

const receiptPostId = "2155201348096402467494182143008730976";
const lensPostId =
  "32673163407290849604652286553467349918842971368700597186584500806512694742322";

describe("resolveCanonicalPublicationIdForFee", () => {
  it("prefers indexer publication id over pending receipt id", () => {
    const indexedPost = {
      __typename: "Repost",
      id: lensPostId
    } as IndexedPublicationForSocialPaymentFee;

    expect(
      resolveCanonicalPublicationIdForFee(indexedPost, receiptPostId)
    ).toBe(lensPostId);
  });

  it("falls back to pending id when indexer post is missing", () => {
    expect(resolveCanonicalPublicationIdForFee(null, receiptPostId)).toBe(
      receiptPostId
    );
  });
});
describe("migratePendingFeeForIndexedPublication", () => {
  it("migrates pending record matched by createPostTxHash", () => {
    pendingSocialPaymentFeeStore.setState({
      pendingByPostId: {
        [receiptPostId.toLowerCase()]: {
          action: SocialPaymentActionType.REPOST,
          createPostTxHash:
            "0xd04a90631a44290fbfd15a932747697eeb512837d6daa9fd7c975ad72bb31093",
          expiresAt: Date.now() + 60_000,
          feeLabel: "REPOST",
          heyReceiptPostId: receiptPostId,
          lensAccountAddress: "0x1001000000000000000000000000000000000001",
          postId: receiptPostId,
          publicationContext: "repost",
          startedAt: Date.now(),
          status: "awaiting_retry"
        }
      }
    });

    const migrated = migratePendingFeeForIndexedPublication(
      "0xd04a90631a44290fbfd15a932747697eeb512837d6daa9fd7c975ad72bb31093",
      lensPostId
    );

    expect(migrated?.postId).toBe(lensPostId);
    expect(
      pendingSocialPaymentFeeStore.getState().pendingByPostId[
        lensPostId.toLowerCase()
      ]?.postId
    ).toBe(lensPostId);
  });
});

describe("resolveOriginalAuthorForFeeBatch", () => {
  it("prefers commentOn root author for COMMENT fees", () => {
    const indexedPost = {
      __typename: "Post",
      commentOn: {
        author: { address: COMMENT_AUTHOR },
        root: { author: { address: ROOT } }
      }
    } as IndexedPublicationForSocialPaymentFee;

    expect(
      resolveOriginalAuthorForFeeBatch(
        indexedPost,
        SocialPaymentActionType.COMMENT
      )
    ).toBe(ROOT);
  });

  it("prefers repostOf root author for REPOST fees", () => {
    const indexedPost = {
      __typename: "Repost",
      repostOf: {
        author: { address: COMMENT_AUTHOR },
        root: { author: { address: ROOT } }
      }
    } as IndexedPublicationForSocialPaymentFee;

    expect(
      resolveOriginalAuthorForFeeBatch(
        indexedPost,
        SocialPaymentActionType.REPOST
      )
    ).toBe(ROOT);
  });

  it("redirects self-comment on own root to treasury", () => {
    const indexedPost = {
      __typename: "Post",
      commentOn: {
        author: { address: ROOT },
        root: null
      }
    } as IndexedPublicationForSocialPaymentFee;

    expect(
      resolveOriginalAuthorForFeeBatch(
        indexedPost,
        SocialPaymentActionType.COMMENT,
        undefined,
        ROOT
      )
    ).toBe(HEY_TREASURY);
  });
});

describe("syncPendingFeeRecordToCanonicalPostId", () => {
  it("migrates pending store key to canonical publication id", () => {
    pendingSocialPaymentFeeStore.setState({
      pendingByPostId: {
        [receiptPostId.toLowerCase()]: {
          action: SocialPaymentActionType.REPOST,
          createPostTxHash: "0xabc",
          expiresAt: Date.now() + 60_000,
          feeLabel: "REPOST",
          lensAccountAddress: "0x1001000000000000000000000000000000000001",
          postId: receiptPostId,
          publicationContext: "repost",
          startedAt: Date.now(),
          status: "awaiting_retry"
        }
      }
    });

    const migrated = syncPendingFeeRecordToCanonicalPostId(
      pendingSocialPaymentFeeStore.getState().pendingByPostId[
        receiptPostId.toLowerCase()
      ],
      lensPostId
    );

    expect(migrated.postId).toBe(lensPostId);
    expect(migrated.heyReceiptPostId).toBe(receiptPostId);
    expect(
      pendingSocialPaymentFeeStore.getState().pendingByPostId[
        lensPostId.toLowerCase()
      ]?.postId
    ).toBe(lensPostId);
    expect(
      pendingSocialPaymentFeeStore.getState().pendingByPostId[
        receiptPostId.toLowerCase()
      ]
    ).toBeUndefined();
  });
});
