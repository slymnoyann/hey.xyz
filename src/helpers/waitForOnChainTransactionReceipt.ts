import type { Hex } from "viem";
import { createPublicClient } from "viem";
import { CHAIN } from "@/data/chain";
import getRpc from "@/helpers/getRpc";
import { waitForReceipt } from "@/helpers/waitForReceipt";

const lensPublicClient = createPublicClient({
  chain: CHAIN,
  transport: getRpc()
});

/**
 * Waits for an L2 receipt via RPC. Prefer this over Lens GraphQL `transactionStatus`
 * for txs we broadcast locally — the indexer often lags and times out at 60s.
 */
export const waitForOnChainTransactionReceipt = (
  hash: Hex,
  timeoutMs?: number
) => waitForReceipt(lensPublicClient, { hash, timeoutMs });
