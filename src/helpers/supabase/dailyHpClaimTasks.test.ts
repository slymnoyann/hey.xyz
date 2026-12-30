import { describe, expect, it, vi } from "vitest";
import {
  type DailyHpClaimStatus,
  normalizeTasks,
  reportDailyHpStockTradeWithRetry
} from "@/helpers/supabase/dailyHpClaim";

describe("normalizeTasks", () => {
  it("always returns post, comment, repost, quote and stock trade in order", () => {
    expect(normalizeTasks(null).map((task) => task.actionType)).toEqual([
      0, 1, 2, 3, 4
    ]);
  });

  it("keeps the server state per action type, whatever the order", () => {
    const tasks = normalizeTasks([
      { actionType: 3, claimed: false, done: true },
      { actionType: 0, claimed: true, done: true }
    ]);

    expect(tasks).toEqual([
      { actionType: 0, claimed: true, done: true },
      { actionType: 1, claimed: false, done: false },
      { actionType: 2, claimed: false, done: false },
      { actionType: 3, claimed: false, done: true },
      { actionType: 4, claimed: false, done: false }
    ]);
  });

  it("keeps the stock-trade task the server reports", () => {
    expect(
      normalizeTasks([{ actionType: 4, claimed: false, done: true }])[4]
    ).toEqual({ actionType: 4, claimed: false, done: true });
  });

  it("never reports a task as claimed when it was not done", () => {
    expect(
      normalizeTasks([{ actionType: 1, claimed: true, done: false }])[1]
    ).toEqual({ actionType: 1, claimed: false, done: false });
  });

  it("ignores unknown action types", () => {
    expect(
      normalizeTasks([{ actionType: 9, claimed: true, done: true }]).some(
        (task) => task.done
      )
    ).toBe(false);
  });
});

const stubStatus = (stockTradeStatus: string): DailyHpClaimStatus =>
  ({
    claimableHp: stockTradeStatus === "recorded" ? 1 : 0,
    eligible: stockTradeStatus === "recorded",
    state: stockTradeStatus === "recorded" ? "claimable" : "not_eligible",
    stockTradeStatus,
    tasks: normalizeTasks(
      stockTradeStatus === "recorded"
        ? [{ actionType: 4, claimed: false, done: true }]
        : []
    )
  }) as DailyHpClaimStatus;

describe("reportDailyHpStockTradeWithRetry", () => {
  it("retries lookup_failed until the receipt is indexed", async () => {
    const report = vi
      .fn<(hash: string) => Promise<DailyHpClaimStatus>>()
      .mockResolvedValueOnce(stubStatus("lookup_failed"))
      .mockResolvedValueOnce(stubStatus("recorded"));

    const result = await reportDailyHpStockTradeWithRetry("0xabc", {
      maxAttempts: 3,
      report,
      retryDelayMs: 0
    });

    expect(report).toHaveBeenCalledTimes(2);
    expect(result.stockTradeStatus).toBe("recorded");
    expect(result.eligible).toBe(true);
  });

  it("retries transient network errors and succeeds", async () => {
    const report = vi
      .fn<(hash: string) => Promise<DailyHpClaimStatus>>()
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(stubStatus("recorded"));

    const result = await reportDailyHpStockTradeWithRetry("0xabc", {
      maxAttempts: 3,
      report,
      retryDelayMs: 0
    });

    expect(report).toHaveBeenCalledTimes(2);
    expect(result.stockTradeStatus).toBe("recorded");
  });

  it("does not retry permanent rejections like not_owner_wallet", async () => {
    const report = vi
      .fn<(hash: string) => Promise<DailyHpClaimStatus>>()
      .mockResolvedValue(stubStatus("not_owner_wallet"));

    const result = await reportDailyHpStockTradeWithRetry("0xabc", {
      maxAttempts: 3,
      report,
      retryDelayMs: 0
    });

    expect(report).toHaveBeenCalledTimes(1);
    expect(result.stockTradeStatus).toBe("not_owner_wallet");
  });
});
