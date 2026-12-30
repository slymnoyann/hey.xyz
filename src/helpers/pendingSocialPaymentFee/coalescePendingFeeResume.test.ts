import { describe, expect, it, vi } from "vitest";
import {
  coalescePendingFeeResume,
  isPendingFeeResumeInFlight,
  resolvePendingFeeResumeCoalesceKey
} from "@/helpers/pendingSocialPaymentFee/coalescePendingFeeResume";

describe("coalescePendingFeeResume", () => {
  it("uses createPostTxHash as the coalesce key", () => {
    expect(
      resolvePendingFeeResumeCoalesceKey({
        createPostTxHash: "0xAbC",
        postId: "123"
      })
    ).toBe("tx:0xabc");
  });

  it("returns the same in-flight promise for duplicate resume calls", async () => {
    const run = vi.fn().mockResolvedValue({ status: "completed" });

    const first = coalescePendingFeeResume("tx:0xabc", run);
    const second = coalescePendingFeeResume("tx:0xabc", run);

    expect(isPendingFeeResumeInFlight("tx:0xabc")).toBe(true);
    expect(first).toBe(second);
    await expect(first).resolves.toEqual({ status: "completed" });
    expect(run).toHaveBeenCalledTimes(1);
    expect(isPendingFeeResumeInFlight("tx:0xabc")).toBe(false);
  });
});
