import type { Address, Hex } from "viem";
import isUserRejectedError from "@/helpers/isUserRejectedError";
import type { StockTradeSide } from "@/helpers/tokenizedStockTrade/swap";

/** Standard ERC-20 `approve(address,uint256)` 4-byte selector. */
const ERC20_APPROVE_SELECTOR = "0x095ea7b3";
const APPROVE_CALLDATA_MIN_LENGTH = 138;
const SETTLEMENT_POLL_INITIAL_DELAY_MS = 5_000;
const SETTLEMENT_POLL_INTERVAL_MS = 4_000;

/**
 * Extracts the `spender` address from standard ERC-20 `approve(address,uint256)`
 * calldata so the client can verify on-chain allowance directly when a mobile
 * WalletConnect session drops the JSON-RPC response in the background.
 */
export const extractApproveSpender = (data: Hex): Address | null => {
  if (
    !data.toLowerCase().startsWith(ERC20_APPROVE_SELECTOR) ||
    data.length < APPROVE_CALLDATA_MIN_LENGTH
  ) {
    return null;
  }

  const rawSpender = data.slice(34, 74);

  if (!/^[a-fA-F0-9]{40}$/.test(rawSpender)) {
    return null;
  }

  return `0x${rawSpender}` as Address;
};

/**
 * Whether the on-chain share balance moved in the direction of the order.
 *
 * Used only as a recovery signal when a mobile wallet broadcasts and mines the
 * swap while the browser tab was suspended and WalletConnect never delivered
 * the transaction hash back.
 */
export const isTradeBalanceSettled = ({
  postTradeTokenBalance,
  preTradeTokenBalance,
  side
}: {
  postTradeTokenBalance: bigint;
  preTradeTokenBalance: bigint;
  side: StockTradeSide;
}): boolean =>
  side === "buy"
    ? postTradeTokenBalance > preTradeTokenBalance
    : postTradeTokenBalance < preTradeTokenBalance;

export interface StepSettlementResult {
  hash: Hex | null;
  settledVia: "onchain" | "receipt";
}

interface AwaitStepWithOnChainFallbackParams {
  /**
   * Checks on-chain state (allowance for `approve`, share balance for `swap`)
   * to detect transactions that already landed while WalletConnect was asleep.
   */
  checkSettledOnChain: () => Promise<boolean>;
  initialDelayMs?: number;
  pollIntervalMs?: number;
  /** Sends the wallet transaction and waits for its on-chain receipt. */
  sendAndConfirm: () => Promise<Hex>;
  signal?: AbortSignal;
}

/**
 * Races the normal wallet sign + receipt path against on-chain state polling
 * triggered on tab visibility return and at a steady interval.
 *
 * On mobile browsers, switching to MetaMask / Trust Wallet suspends the page's
 * WebSocket so `eth_sendTransaction` can hang even after the transaction is
 * mined on Base. Polling the resulting on-chain state guarantees the UI never
 * gets stuck in a loading state once the purchase or approval has landed.
 */
export const awaitStepWithOnChainFallback = ({
  checkSettledOnChain,
  initialDelayMs = SETTLEMENT_POLL_INITIAL_DELAY_MS,
  pollIntervalMs = SETTLEMENT_POLL_INTERVAL_MS,
  sendAndConfirm,
  signal
}: AwaitStepWithOnChainFallbackParams): Promise<StepSettlementResult> =>
  new Promise<StepSettlementResult>((resolve, reject) => {
    let settled = false;
    let checking = false;
    let initialTimer: ReturnType<typeof setTimeout> | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    const cleanup = () => {
      if (initialTimer !== null) {
        clearTimeout(initialTimer);
        initialTimer = null;
      }

      if (pollTimer !== null) {
        clearInterval(pollTimer);
        pollTimer = null;
      }

      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibility);
      }

      signal?.removeEventListener("abort", handleAbort);
    };

    const finishResolve = (result: StepSettlementResult) => {
      if (settled) {
        return;
      }

      settled = true;
      cleanup();
      resolve(result);
    };

    const finishReject = (error: unknown) => {
      if (settled) {
        return;
      }

      settled = true;
      cleanup();
      reject(error);
    };

    const runOnChainCheck = async (): Promise<boolean> => {
      if (settled || checking) {
        return false;
      }

      checking = true;

      try {
        const landed = await checkSettledOnChain();

        if (landed && !settled) {
          finishResolve({ hash: null, settledVia: "onchain" });
          return true;
        }
      } catch {
        // Ignore transient RPC errors during background polling.
      } finally {
        checking = false;
      }

      return false;
    };

    const handleVisibility = () => {
      if (
        typeof document !== "undefined" &&
        document.visibilityState === "visible"
      ) {
        void runOnChainCheck();
      }
    };

    const handleAbort = () => {
      finishReject(new Error("User rejected the request."));
    };

    if (signal?.aborted) {
      handleAbort();
      return;
    }

    signal?.addEventListener("abort", handleAbort, { once: true });

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibility);
    }

    initialTimer = setTimeout(() => {
      void runOnChainCheck();
      pollTimer = setInterval(() => {
        void runOnChainCheck();
      }, pollIntervalMs);
    }, initialDelayMs);

    sendAndConfirm().then(
      (hash) => {
        finishResolve({ hash, settledVia: "receipt" });
      },
      async (error: unknown) => {
        if (settled) {
          return;
        }

        if (isUserRejectedError(error)) {
          finishReject(error);
          return;
        }

        // Before surfacing a transport/timeout error, verify whether the tx
        // actually succeeded on-chain while the wallet connection dropped.
        const landed = await checkSettledOnChain().catch(() => false);

        if (landed) {
          finishResolve({ hash: null, settledVia: "onchain" });
          return;
        }

        finishReject(error);
      }
    );
  });
