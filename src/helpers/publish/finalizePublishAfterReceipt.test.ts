import { beforeEach, describe, expect, it, vi } from "vitest";

const waitForPublishTransactionReceipt = vi.fn();
const pollPostIndexedForPublishInBackground = vi.fn();

vi.mock("@/helpers/waitForPublishTransactionReceipt", () => ({
  waitForPublishTransactionReceipt
}));
vi.mock("@/helpers/waitForPostIndexedByTxHash", () => ({
  pollPostIndexedForPublishInBackground
}));
vi.mock("@/helpers/publish/createPublishIndexedPostFetchers", () => ({
  createPublishIndexedPostFetchers: vi.fn()
}));
vi.mock("@/helpers/publish/lensIndexerLag", () => ({
  fetchLensIndexerLagMs: vi.fn(),
  isLensIndexerLagging: () => false
}));

const { runPublishAfterBroadcast } = await import(
  "./finalizePublishAfterReceipt"
);

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const start = () => {
  const handlers = {
    onBroadcast: vi.fn(),
    onIndexed: vi.fn(),
    onReceiptFailed: vi.fn(),
    onReceiptSlow: vi.fn()
  };

  runPublishAfterBroadcast({
    ...handlers,
    fetchers: {} as never,
    logContext: "[test]",
    txHash: "0xabc"
  });

  return handlers;
};

describe("runPublishAfterBroadcast", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    waitForPublishTransactionReceipt.mockReset();
    pollPostIndexedForPublishInBackground.mockReset();
  });

  it("reports a failure only when the transaction reverted", async () => {
    waitForPublishTransactionReceipt.mockRejectedValue(
      new Error("Transaction reverted")
    );

    const handlers = start();
    await flush();

    expect(handlers.onBroadcast).toHaveBeenCalled();
    expect(handlers.onReceiptFailed).toHaveBeenCalledTimes(1);
    expect(handlers.onReceiptSlow).not.toHaveBeenCalled();
    expect(pollPostIndexedForPublishInBackground).not.toHaveBeenCalled();
  });

  it("keeps following the tx through the indexer when the receipt is slow", async () => {
    waitForPublishTransactionReceipt.mockRejectedValue(
      new Error("Timed out while waiting for transaction")
    );

    const handlers = start();
    await flush();

    expect(handlers.onReceiptFailed).not.toHaveBeenCalled();
    expect(handlers.onReceiptSlow).toHaveBeenCalledTimes(1);
    expect(pollPostIndexedForPublishInBackground).toHaveBeenCalledWith(
      expect.objectContaining({ txHash: "0xabc" })
    );
  });

  it("delivers the indexed post once from the indexer poll", async () => {
    waitForPublishTransactionReceipt.mockResolvedValue({ logs: [] });
    const post = { id: "0x01" };
    pollPostIndexedForPublishInBackground.mockImplementation(
      async ({ onIndexed }) => {
        await onIndexed(post);
        await onIndexed(post);
      }
    );

    const handlers = start();
    await flush();
    await flush();

    expect(handlers.onIndexed).toHaveBeenCalledTimes(1);
    expect(handlers.onIndexed).toHaveBeenCalledWith(
      post,
      expect.objectContaining({ source: "indexer" })
    );
  });
});
