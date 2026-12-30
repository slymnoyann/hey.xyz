import { describe, expect, it, vi } from "vitest";
import {
  LensTransactionStatusFailedError,
  waitForLensTransactionStatusFinished
} from "@/helpers/publish/waitForLensTransactionStatusFinished";

describe("waitForLensTransactionStatusFinished", () => {
  it("returns true when status becomes finished", async () => {
    vi.useFakeTimers();

    const fetchTransactionStatus = vi
      .fn()
      .mockResolvedValueOnce({ outcome: "pending" })
      .mockResolvedValueOnce({ outcome: "finished" });

    const promise = waitForLensTransactionStatusFinished({
      deadlineMs: Date.now() + 5000,
      fetchTransactionStatus,
      txHash: "0xabc"
    });

    await vi.runAllTimersAsync();

    await expect(promise).resolves.toBe(true);
    expect(fetchTransactionStatus).toHaveBeenCalledTimes(2);

    vi.useRealTimers();
  });

  it("throws when status reports failure", async () => {
    const fetchTransactionStatus = vi.fn().mockResolvedValue({
      failureReason: "reverted",
      outcome: "failed"
    });

    await expect(
      waitForLensTransactionStatusFinished({
        deadlineMs: Date.now() + 5000,
        fetchTransactionStatus,
        txHash: "0xabc"
      })
    ).rejects.toBeInstanceOf(LensTransactionStatusFailedError);
  });

  it("returns false when deadline passes without finish", async () => {
    vi.useFakeTimers();

    const fetchTransactionStatus = vi
      .fn()
      .mockResolvedValue({ outcome: "pending" });

    const promise = waitForLensTransactionStatusFinished({
      deadlineMs: Date.now() + 100,
      fetchTransactionStatus,
      txHash: "0xabc"
    });

    await vi.runAllTimersAsync();

    await expect(promise).resolves.toBe(false);

    vi.useRealTimers();
  });
});
