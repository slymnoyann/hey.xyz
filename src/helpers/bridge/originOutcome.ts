import { createPublicClient, type Hex } from "viem";
import {
  ACROSS_CHAIN_BY_ID,
  getAcrossChainTransport
} from "@/data/acrossChains";

/** Whoever asks asks again: a network may only have been out of reach. */
const ORIGIN_TIMEOUT_MS = 60_000;
/** Many networks have a block within the second. */
const ORIGIN_POLL_MS = 1000;

export interface OriginOutcome {
  /** A transaction sped up in the wallet goes on under another hash. */
  hash: string;
  isLost: boolean;
  /** Where anyone can look it up. */
  url: string | null;
}

/**
 * What became of the sending transaction itself. A provider only knows of money
 * that reached it, so one that was reverted, or cancelled in the wallet, would
 * be "on its way" for ever. Null when the network did not say in time.
 */
export const readOriginOutcome = async (
  chainId: number,
  hash: string
): Promise<OriginOutcome | null> => {
  const chain = ACROSS_CHAIN_BY_ID.get(chainId);

  if (!chain) {
    return null;
  }

  let isReplaced = false;

  try {
    const receipt = await createPublicClient({
      chain,
      transport: getAcrossChainTransport(chainId)
    }).waitForTransactionReceipt({
      hash: hash as Hex,
      onReplaced: ({ reason }) => {
        isReplaced = reason !== "repriced";
      },
      pollingInterval: ORIGIN_POLL_MS,
      timeout: ORIGIN_TIMEOUT_MS
    });
    const explorer = chain.blockExplorers?.default.url;

    return {
      hash: receipt.transactionHash,
      isLost: isReplaced || receipt.status === "reverted",
      url: explorer
        ? `${explorer.replace(/\/$/, "")}/tx/${receipt.transactionHash}`
        : null
    };
  } catch {
    return null;
  }
};
