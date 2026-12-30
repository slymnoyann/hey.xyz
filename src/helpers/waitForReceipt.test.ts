import type { Client } from "viem";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { waitForReceipt } from "./waitForReceipt";

const { getTransactionReceipt, waitForTransactionReceipt } = vi.hoisted(() => ({
  getTransactionReceipt: vi.fn(),
  waitForTransactionReceipt: vi.fn()
}));

vi.mock("viem/actions", () => ({
  getTransactionReceipt,
  waitForTransactionReceipt
}));

const client = {} as Client;
const hash = "0x1" as const;
const receipt = { status: "success", transactionHash: hash };
const missing = () => Promise.reject(new Error("not found"));

describe("waitForReceipt", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    getTransactionReceipt.mockReset().mockImplementation(missing);
    waitForTransactionReceipt
      .mockReset()
      .mockReturnValue(new Promise(() => undefined));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("is done as soon as the network has it, whatever viem waits for", async () => {
    const done = vi.fn();

    void waitForReceipt(client, { hash }).then(done);
    await vi.advanceTimersByTimeAsync(3500);
    expect(done).not.toHaveBeenCalled();

    getTransactionReceipt.mockResolvedValue(receipt);
    await vi.advanceTimersByTimeAsync(1000);
    expect(done).toHaveBeenCalledWith(receipt);

    const asked = getTransactionReceipt.mock.calls.length;
    await vi.advanceTimersByTimeAsync(10_000);
    expect(getTransactionReceipt).toHaveBeenCalledTimes(asked);
  });

  it("looks once more before it gives up", async () => {
    let giveUp: (error: Error) => void = () => undefined;
    waitForTransactionReceipt.mockReturnValue(
      new Promise((_, reject) => {
        giveUp = reject;
      })
    );
    const answer = waitForReceipt(client, { hash });
    await vi.advanceTimersByTimeAsync(100);

    getTransactionReceipt.mockResolvedValue(receipt);
    giveUp(new Error("timed out"));
    await vi.advanceTimersByTimeAsync(10);
    expect(await answer).toBe(receipt);
  });

  it("gives up where there is nothing to be found", async () => {
    waitForTransactionReceipt.mockRejectedValue(new Error("timed out"));

    await expect(waitForReceipt(client, { hash })).rejects.toThrow("timed out");
  });

  it("does not take a reverted or cancelled one for done", async () => {
    getTransactionReceipt.mockResolvedValue({ ...receipt, status: "reverted" });
    await expect(waitForReceipt(client, { hash })).rejects.toThrow("reverted");

    getTransactionReceipt.mockImplementation(missing);
    waitForTransactionReceipt.mockImplementation(
      async (
        _: Client,
        { onReplaced }: { onReplaced: (x: object) => void }
      ) => {
        onReplaced({ reason: "cancelled" });
        return { ...receipt, transactionHash: "0x2" };
      }
    );
    await expect(waitForReceipt(client, { hash })).rejects.toThrow("replaced");
  });

  it("goes on with one that was sped up", async () => {
    const faster = { ...receipt, transactionHash: "0x2" };
    waitForTransactionReceipt.mockImplementation(
      async (
        _: Client,
        { onReplaced }: { onReplaced: (x: object) => void }
      ) => {
        onReplaced({ reason: "repriced" });
        return faster;
      }
    );

    expect(await waitForReceipt(client, { hash })).toBe(faster);
  });

  it("does not pile questions up on a slow RPC", async () => {
    getTransactionReceipt.mockReturnValue(new Promise(() => undefined));
    void waitForReceipt(client, { hash });
    await vi.advanceTimersByTimeAsync(20_000);

    expect(getTransactionReceipt).toHaveBeenCalledTimes(2);
  });
});
