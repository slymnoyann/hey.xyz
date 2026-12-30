import type { Hex, TransactionReceipt } from "viem";
import { waitForOnChainTransactionReceipt } from "@/helpers/waitForOnChainTransactionReceipt";

class PublishTransactionWaitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PublishTransactionWaitError";
  }
}

/** Waits for L2 receipt via RPC (faster than Lens GraphQL transactionStatus). */
export const waitForPublishTransactionReceipt = async (
  txHash: string
): Promise<TransactionReceipt> => {
  try {
    return await waitForOnChainTransactionReceipt(txHash as Hex);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Transaction confirmation failed";
    throw new PublishTransactionWaitError(message);
  }
};
