import { describe, expect, it } from "vitest";
import { PENDING_FEE_MAX_AUTO_RESUME_ATTEMPTS } from "@/helpers/pendingSocialPaymentFee/pendingFeeRetryBackoff";
import { shouldAutoResumePendingFee } from "@/helpers/pendingSocialPaymentFee/shouldAutoResumePendingFee";
import { SocialPaymentActionType } from "@/helpers/socialPaymentAction";

const baseRecord = {
  action: SocialPaymentActionType.POST,
  createPostTxHash: "0xabc",
  expiresAt: Date.now() + 60_000,
  feeLabel: "POST",
  lensAccountAddress: "0x1001000000000000000000000000000000000001",
  postId: "123",
  publicationContext: "createPost" as const,
  startedAt: Date.now(),
  status: "awaiting_retry" as const
};

describe("shouldAutoResumePendingFee", () => {
  it("stops auto-resume after an indexer timeout has gone stale", () => {
    expect(
      shouldAutoResumePendingFee({
        ...baseRecord,
        failureReason: "indexer_timeout",
        startedAt: Date.now() - 25 * 60 * 60 * 1000
      })
    ).toBe(false);
  });

  it("does not auto-resume an indexer result marked unknown", () => {
    expect(
      shouldAutoResumePendingFee({
        ...baseRecord,
        failureReason: "indexer_unknown",
        startedAt: Date.now() - 25 * 60 * 60 * 1000
      })
    ).toBe(false);
  });

  it("skips fresh indexer_timeout pending fees", () => {
    expect(
      shouldAutoResumePendingFee({
        ...baseRecord,
        failureReason: "indexer_timeout"
      })
    ).toBe(false);
  });

  it("allows auto-resume for batch_failed pending fees", () => {
    expect(
      shouldAutoResumePendingFee({
        ...baseRecord,
        failureReason: "batch_failed"
      })
    ).toBe(true);
  });

  it("skips pending fees already being processed by publish pipeline", () => {
    expect(
      shouldAutoResumePendingFee({
        ...baseRecord,
        status: "processing"
      })
    ).toBe(false);
  });

  it("waits for the backoff window on a transient failure", () => {
    expect(
      shouldAutoResumePendingFee({
        ...baseRecord,
        failureReason: "batch_failed",
        nextRetryAt: Date.now() + 60_000,
        retryCount: 1
      })
    ).toBe(false);
  });

  it("resumes once the backoff window has passed", () => {
    expect(
      shouldAutoResumePendingFee({
        ...baseRecord,
        failureReason: "batch_failed",
        nextRetryAt: Date.now() - 1_000,
        retryCount: 1
      })
    ).toBe(true);
  });

  it("stops auto-resuming after the attempt budget", () => {
    expect(
      shouldAutoResumePendingFee({
        ...baseRecord,
        failureReason: "batch_failed",
        nextRetryAt: Date.now() - 1_000,
        retryCount: PENDING_FEE_MAX_AUTO_RESUME_ATTEMPTS
      })
    ).toBe(false);
  });

  it("still resumes a balance failure after transient attempts were spent", () => {
    expect(
      shouldAutoResumePendingFee({
        ...baseRecord,
        failureReason: "insufficient_balance",
        retryCount: PENDING_FEE_MAX_AUTO_RESUME_ATTEMPTS
      })
    ).toBe(true);
  });
});
