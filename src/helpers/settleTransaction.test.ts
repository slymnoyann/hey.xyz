import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { settleTransaction } from "./settleTransaction";

const answer = vi.fn();
const onIndexed = vi.fn();
const onLateError = vi.fn();
const settle = (patienceMs?: number) =>
  settleTransaction({
    fetchTransactionStatus: answer,
    hash: "0x1",
    onIndexed,
    onLateError,
    ...(patienceMs === undefined ? {} : { patienceMs })
  });

describe("settleTransaction", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, "info").mockReturnValue(undefined);
    vi.spyOn(console, "debug").mockReturnValue(undefined);
    vi.spyOn(console, "warn").mockReturnValue(undefined);
    answer.mockReset().mockResolvedValue({ outcome: "pending" });
    onIndexed.mockReset();
    onLateError.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("brings the page up to date first where Lens is quick", async () => {
    const order: string[] = [];
    answer.mockResolvedValue({ outcome: "finished" });
    onIndexed.mockImplementation(async () => {
      order.push("fresh");
    });

    await settle();
    order.push("done");
    expect(order).toEqual(["fresh", "done"]);
  });

  it("does not keep a finished transaction waiting for Lens", async () => {
    const done = vi.fn();

    void settle().then(done);
    await vi.advanceTimersByTimeAsync(3900);
    expect(done).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(done).toHaveBeenCalled();
    expect(onIndexed).not.toHaveBeenCalled();

    // Lens has it half a minute later, and the page follows by itself.
    answer.mockResolvedValue({ outcome: "finished" });
    await vi.advanceTimersByTimeAsync(3000);
    expect(onIndexed).toHaveBeenCalledTimes(1);
    expect(onLateError).not.toHaveBeenCalled();
  });

  it("looks for fresh data at the end, also where Lens never answered", async () => {
    void settle();
    await vi.advanceTimersByTimeAsync(65_000);
    expect(onIndexed).toHaveBeenCalledTimes(1);
  });

  it("reports a refusal to whoever is there to hear it", async () => {
    answer.mockResolvedValue({ failureReason: "no", outcome: "failed" });
    await expect(settle()).rejects.toThrow("no");
    expect(onLateError).not.toHaveBeenCalled();

    answer.mockResolvedValue({ outcome: "pending" });
    void settle();
    await vi.advanceTimersByTimeAsync(4100);
    answer.mockResolvedValue({ failureReason: "no", outcome: "failed" });
    await vi.advanceTimersByTimeAsync(3000);
    expect(onLateError).toHaveBeenCalledTimes(1);
  });

  it("does not call it failed when only the refresh did", async () => {
    answer.mockResolvedValue({ outcome: "finished" });
    onIndexed.mockRejectedValue(new Error("offline"));

    await expect(settle()).resolves.toBeUndefined();
    expect(onLateError).not.toHaveBeenCalled();
  });

  it("waits longer for what Lens has to know first", async () => {
    const done = vi.fn();

    void settle(60_000).then(done);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(done).not.toHaveBeenCalled();

    answer.mockResolvedValue({ outcome: "finished" });
    await vi.advanceTimersByTimeAsync(3000);
    expect(done).toHaveBeenCalled();
  });
});
