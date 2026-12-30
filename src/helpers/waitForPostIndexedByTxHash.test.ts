import { describe, expect, it, vi } from "vitest";
import { LensTransactionStatusFailedError } from "@/helpers/publish/waitForLensTransactionStatusFinished";
import {
  PostIndexedWaitError,
  pollPostIndexedForPublishInBackground,
  waitForPostIndexedForPublish
} from "@/helpers/waitForPostIndexedByTxHash";
import type { IndexedPublicationForSocialPaymentFee } from "@/hooks/useSocialPaymentFeeAfterIndexedPost";

const stubPost = (id: string): IndexedPublicationForSocialPaymentFee =>
  ({
    __typename: "Post",
    id
  }) as IndexedPublicationForSocialPaymentFee;

const pendingStatus = vi
  .fn()
  .mockResolvedValue({ outcome: "pending" as const });

describe("waitForPostIndexedForPublish", () => {
  it("returns post from postId lookup before txHash", async () => {
    const fetchByPostId = vi.fn().mockResolvedValue({
      graphQLErrorMessages: [],
      post: stubPost("post-from-id")
    });
    const fetchByTxHash = vi.fn();

    const post = await waitForPostIndexedForPublish({
      fetchers: { fetchByPostId, fetchByTxHash },
      receiptPostId: "2155201348096402467494182143008730976",
      timeout: 500,
      txHash: "0xabc"
    });

    expect(post.id).toBe("post-from-id");
    expect(fetchByPostId).toHaveBeenCalledTimes(1);
    expect(fetchByTxHash).not.toHaveBeenCalled();
  });

  it("does not query txHash when the receipt has a postId", async () => {
    vi.useFakeTimers();

    const fetchByPostId = vi
      .fn()
      .mockResolvedValueOnce({ graphQLErrorMessages: [], post: null })
      .mockResolvedValue({
        graphQLErrorMessages: [],
        post: stubPost("post-from-id")
      });
    const fetchByTxHash = vi.fn();

    const promise = waitForPostIndexedForPublish({
      fetchers: { fetchByPostId, fetchByTxHash },
      receiptPostId: "2155201348096402467494182143008730976",
      timeout: 5_000,
      txHash: "0xabc"
    });

    await vi.runAllTimersAsync();
    const post = await promise;

    expect(post.id).toBe("post-from-id");
    expect(fetchByTxHash).not.toHaveBeenCalled();

    vi.useRealTimers();
  });

  it("throws after final postId lookup on timeout", async () => {
    vi.useFakeTimers();

    const fetchByPostId = vi.fn().mockResolvedValue({
      graphQLErrorMessages: [],
      post: null
    });
    const fetchByTxHash = vi.fn().mockResolvedValue({
      graphQLErrorMessages: [],
      post: null
    });

    const promise = waitForPostIndexedForPublish({
      fetchers: { fetchByPostId, fetchByTxHash },
      receiptPostId: "2155201348096402467494182143008730976",
      timeout: 100,
      txHash: "0xabc"
    });

    const expectRejection =
      expect(promise).rejects.toBeInstanceOf(PostIndexedWaitError);
    await vi.runAllTimersAsync();
    await expectRejection;

    expect(fetchByPostId.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(fetchByTxHash).not.toHaveBeenCalled();

    vi.useRealTimers();
  });

  it("resolves on final postId lookup after poll timeout", async () => {
    vi.useFakeTimers();

    const fetchByPostId = vi
      .fn()
      .mockResolvedValueOnce({ graphQLErrorMessages: [], post: null })
      .mockResolvedValue({
        graphQLErrorMessages: [],
        post: stubPost("late-post-id")
      });
    const fetchByTxHash = vi.fn().mockResolvedValue({
      graphQLErrorMessages: [],
      post: null
    });

    const promise = waitForPostIndexedForPublish({
      fetchers: { fetchByPostId, fetchByTxHash },
      logContext: "[test]",
      receiptPostId: "2155201348096402467494182143008730976",
      timeout: 100,
      txHash: "0xabc"
    });

    await vi.runAllTimersAsync();

    const post = await promise;

    expect(post.id).toBe("late-post-id");

    vi.useRealTimers();
  });

  it("looks up the post while transactionStatus is still pending", async () => {
    const fetchByPostId = vi.fn().mockResolvedValue({
      graphQLErrorMessages: [],
      post: stubPost("post-while-pending")
    });
    const fetchByTxHash = vi.fn();
    const fetchTransactionStatus = vi
      .fn()
      .mockResolvedValue({ outcome: "pending" });

    const post = await waitForPostIndexedForPublish({
      fetchers: {
        fetchByPostId,
        fetchByTxHash,
        fetchTransactionStatus
      },
      receiptPostId: "2155201348096402467494182143008730976",
      timeout: 5000,
      txHash: "0xabc"
    });

    expect(post.id).toBe("post-while-pending");
    expect(fetchByPostId).toHaveBeenCalled();
    expect(fetchByTxHash).not.toHaveBeenCalled();
  });

  it("retries a network error instead of giving up", async () => {
    vi.useFakeTimers();

    const fetchByPostId = vi
      .fn()
      .mockRejectedValueOnce(new Error("Failed to fetch"))
      .mockResolvedValue({
        graphQLErrorMessages: [],
        post: stubPost("post-after-retry")
      });

    const promise = waitForPostIndexedForPublish({
      fetchers: {
        fetchByPostId,
        fetchByTxHash: vi.fn()
      },
      receiptPostId: "2155201348096402467494182143008730976",
      timeout: 5_000,
      txHash: "0xabc"
    });

    await vi.runAllTimersAsync();
    const post = await promise;

    expect(post.id).toBe("post-after-retry");
    expect(fetchByPostId.mock.calls.length).toBeGreaterThanOrEqual(2);

    vi.useRealTimers();
  });

  it("falls back to post poll when transactionStatus never finishes", async () => {
    vi.useFakeTimers();

    const fetchByPostId = vi.fn().mockResolvedValue({
      graphQLErrorMessages: [],
      post: null
    });
    const fetchByTxHash = vi.fn().mockResolvedValue({
      graphQLErrorMessages: [],
      post: stubPost("post-from-fallback")
    });
    const fetchTransactionStatus = pendingStatus;

    const promise = waitForPostIndexedForPublish({
      fetchers: {
        fetchByPostId,
        fetchByTxHash,
        fetchTransactionStatus
      },
      timeout: 500,
      txHash: "0xabc"
    });

    await vi.runAllTimersAsync();
    const post = await promise;

    expect(post.id).toBe("post-from-fallback");
    expect(fetchTransactionStatus).toHaveBeenCalled();
    expect(fetchByTxHash).toHaveBeenCalled();

    vi.useRealTimers();
  });

  it("throws when transactionStatus reports failure", async () => {
    const fetchByPostId = vi.fn();
    const fetchByTxHash = vi.fn();
    const fetchTransactionStatus = vi.fn().mockResolvedValue({
      failureReason: "reverted",
      outcome: "failed"
    });

    await expect(
      waitForPostIndexedForPublish({
        fetchers: {
          fetchByPostId,
          fetchByTxHash,
          fetchTransactionStatus
        },
        timeout: 500,
        txHash: "0xabc"
      })
    ).rejects.toBeInstanceOf(LensTransactionStatusFailedError);
  });

  it("routes indexer failure away from the timeout callback", async () => {
    const onGiveUp = vi.fn();
    const onIndexingFailed = vi.fn();
    const onIndexed = vi.fn();

    pollPostIndexedForPublishInBackground({
      fetchers: {
        fetchByPostId: vi.fn().mockResolvedValue({
          graphQLErrorMessages: [],
          post: null
        }),
        fetchByTxHash: vi.fn(),
        fetchTransactionStatus: vi.fn().mockResolvedValue({
          failureReason: "metadata",
          outcome: "failed"
        })
      },
      onGiveUp,
      onIndexed,
      onIndexingFailed,
      timeout: 5_000,
      txHash: "0xabc"
    });

    await vi.waitFor(() => {
      expect(onIndexingFailed).toHaveBeenCalledTimes(1);
    });
    expect(onGiveUp).not.toHaveBeenCalled();
    expect(onIndexed).not.toHaveBeenCalled();
  });
});
