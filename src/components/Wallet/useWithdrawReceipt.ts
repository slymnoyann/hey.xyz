import type { Hex } from "viem";
import { useWaitForTransactionReceipt } from "wagmi";

const GIVE_UP_MS = 90_000;

/**
 * Whether it has arrived. The sheet and the watch behind it ask with the same
 * words and so share one answer.
 */
export const useWithdrawReceipt = (hash: Hex | null) =>
  useWaitForTransactionReceipt({
    hash: hash ?? undefined,
    query: { enabled: hash !== null, retry: false },
    timeout: GIVE_UP_MS
  });
