import { describe, expect, it } from "vitest";
import {
  buildIndexedPostStubForSocialPaymentFee,
  buildIndexedPostStubFromPendingRecord
} from "@/helpers/publish/buildIndexedPostStubForSocialPaymentFee";
import { SocialPaymentActionType } from "@/helpers/socialPaymentAction";

const lensPostId =
  "32673163407290849604652286553467349918842971368700597186584500806512694742322";
const originalAuthor = "0x1007000000000000000000000000000000000007";
const lensAccount = "0x1001000000000000000000000000000000000001";
const feedAddress = "0xcB5E109FFC0E15565082d78E68dDDf2573703580";

describe("buildIndexedPostStubForSocialPaymentFee", () => {
  it("builds quote posts with quoteOf metadata", () => {
    const stub = buildIndexedPostStubForSocialPaymentFee({
      context: "createPost",
      postId: lensPostId,
      reference: "quote",
      referencedPost: {
        author: { address: originalAuthor },
        feed: { address: feedAddress },
        id: "123"
      },
      targetPost: {
        author: { address: lensAccount },
        feed: { address: feedAddress }
      }
    });

    expect(stub.__typename).toBe("Post");
    expect(String(stub.id)).toBe(lensPostId);
    expect(stub.quoteOf?.author?.address).toBe(originalAuthor);
  });

  it("builds comment posts with commentOn metadata", () => {
    const stub = buildIndexedPostStubForSocialPaymentFee({
      context: "createPost",
      postId: lensPostId,
      reference: "comment",
      referencedPost: {
        author: { address: originalAuthor },
        feed: { address: feedAddress },
        id: "456"
      },
      targetPost: {
        author: { address: lensAccount },
        feed: { address: feedAddress }
      }
    });

    expect(stub.__typename).toBe("Post");
    expect(String(stub.id)).toBe(lensPostId);
    expect(stub.commentOn?.author?.address).toBe(originalAuthor);
  });
});

describe("buildIndexedPostStubFromPendingRecord", () => {
  it("builds QT pending stubs from action metadata", () => {
    const stub = buildIndexedPostStubFromPendingRecord({
      action: SocialPaymentActionType.QT,
      createPostTxHash: "0xabc",
      expiresAt: Date.now() + 60_000,
      feedAddress,
      feeLabel: "QT",
      heyReceiptPostId: "2155",
      lensAccountAddress: lensAccount,
      originalAuthor,
      postId: lensPostId,
      publicationContext: "createPost",
      startedAt: Date.now(),
      status: "awaiting_retry"
    });

    expect(stub?.quoteOf?.author?.address).toBe(originalAuthor);
    expect(String(stub?.id)).toBe(lensPostId);
  });

  it("builds COMMENT pending stubs from action metadata", () => {
    const stub = buildIndexedPostStubFromPendingRecord({
      action: SocialPaymentActionType.COMMENT,
      createPostTxHash: "0xabc",
      expiresAt: Date.now() + 60_000,
      feedAddress,
      feeLabel: "COMMENT",
      heyReceiptPostId: "2155",
      lensAccountAddress: lensAccount,
      originalAuthor,
      postId: lensPostId,
      publicationContext: "createPost",
      startedAt: Date.now(),
      status: "awaiting_retry"
    });

    expect(stub?.commentOn?.author?.address).toBe(originalAuthor);
    expect(String(stub?.id)).toBe(lensPostId);
  });
});
