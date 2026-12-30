import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { Address, Hex } from "viem";
import { useConfig } from "wagmi";
import { WALLET_ERRORS } from "@/data/errors";
import errorToast from "@/helpers/errorToast";
import { hapticSelection } from "@/helpers/haptics";
import isSameAddress from "@/helpers/isSameAddress";
import isUserRejectedError from "@/helpers/isUserRejectedError";
import { StockLoanChangedError } from "@/helpers/stockLoan/guard";
import type { LoanStep } from "@/helpers/stockLoan/transactions";
import { BASE_CHAIN_ID } from "@/helpers/tokenizedStockTrade/chain";
import {
  sendBaseStockTransaction,
  waitForBaseStockTrade
} from "@/helpers/tokenizedStockTrade/swap";
import { awaitStepWithOnChainFallback } from "@/helpers/tokenizedStockTrade/tradeExecution";
import { getWalletClientWithRetry } from "@/helpers/walletConnectionResilience";
import useHandleWrongNetwork from "@/hooks/useHandleWrongNetwork";
import { useLocale } from "@/hooks/useLocale";
import { invalidateStockLoan } from "@/hooks/useStockLoan";
import { useStockLoanModalStore } from "@/store/non-persisted/modal/useStockLoanModalStore";
import useWalletRequestStore, {
  dropWalletRequest
} from "@/store/non-persisted/wallet/useWalletRequestStore";

/** A public node can trail the block that just landed; one more read catches up. */
export const SECOND_REFRESH_MS = 4000;

export interface GuardedStep extends LoanStep {
  /** Last look before the wallet opens; throws to stop the step. */
  guard?: () => Promise<void>;
}

interface SignedRun {
  index: number;
  onDone: (hash: Hex | null) => void;
  /** Whose position the steps were built for. */
  owner: Address;
  phase: "ready" | "signing";
  steps: GuardedStep[];
}

/**
 * Walks a sheet through its transactions, one signature at a time.
 *
 * After each one lands the walk stops and waits for a tap: browsers block a
 * second wallet redirect that no gesture asked for. Whatever landed stays done,
 * so a declined or failed step is retried on its own.
 */
const useSignedSteps = () => {
  const { t } = useLocale();
  const config = useConfig();
  const queryClient = useQueryClient();
  const handleWrongNetwork = useHandleWrongNetwork();
  const { show: isSheetOpen } = useStockLoanModalStore();
  const [run, setRun] = useState<SignedRun | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const isSigningRef = useRef(false);

  // Closing the sheet is the way out, at the tap and not once the sheet has
  // finished leaving. A transaction already on its way may still land without
  // anyone watching.
  useEffect(() => {
    if (!isSheetOpen) {
      return;
    }

    return () => {
      abortRef.current?.abort();

      if (isSigningRef.current) {
        dropWalletRequest();
        window.setTimeout(
          () => invalidateStockLoan(queryClient),
          2 * SECOND_REFRESH_MS
        );
      }
    };
  }, [isSheetOpen, queryClient]);

  const refresh = () => {
    invalidateStockLoan(queryClient);
    window.setTimeout(
      () => invalidateStockLoan(queryClient),
      SECOND_REFRESH_MS
    );
  };

  const sign = async (current: SignedRun, signal: AbortSignal) => {
    const step = current.steps[current.index];
    isSigningRef.current = true;
    setRun({ ...current, phase: "signing" });

    try {
      await handleWrongNetwork({
        chainId: BASE_CHAIN_ID,
        forceOwnerWallet: true
      });

      const walletClient = await getWalletClientWithRetry(config, {
        chainId: BASE_CHAIN_ID
      });

      if (!walletClient?.account) {
        throw new Error(WALLET_ERRORS.NO_ACTIVE_CONNECTION);
      }

      // The steps name their owner, so another account's signature would only
      // fail on chain after paying the fee.
      if (!isSameAddress(walletClient.account.address, current.owner)) {
        throw new StockLoanChangedError("Wallet changed between steps");
      }

      await step.guard?.();

      const { hash } = await awaitStepWithOnChainFallback({
        checkSettledOnChain: step.isSettled,
        sendAndConfirm: async () => {
          const txHash = await sendBaseStockTransaction(walletClient, {
            data: step.data,
            to: step.to
          });

          await waitForBaseStockTrade(txHash);
          return txHash;
        },
        signal
      });

      useWalletRequestStore.setState({ request: null });
      refresh();

      if (current.index === current.steps.length - 1) {
        setRun(null);
        current.onDone(hash);
        return;
      }

      setRun({ ...current, index: current.index + 1, phase: "ready" });
    } catch (error) {
      if (signal.aborted) {
        return;
      }

      useWalletRequestStore.setState({ request: null });

      if (error instanceof StockLoanChangedError) {
        toast.error(t("stockLoan.changed"), { id: "error" });
        setRun(null);
        return;
      }

      if (!isUserRejectedError(error)) {
        console.error("[StockLoan] Step failed", step.key, error);
      }

      if (current.index === 0 || isUserRejectedError(error)) {
        errorToast(error);
      } else {
        toast.error(t("stockLoan.stepFailed"), { id: "error" });
      }

      // Nothing has landed before the first step, so the form is the way back.
      setRun(current.index === 0 ? null : { ...current, phase: "ready" });
    } finally {
      isSigningRef.current = false;
    }
  };

  const nextSignal = (): AbortSignal => {
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    return abortRef.current.signal;
  };

  return {
    /** Signs the step the walk is waiting on. */
    continueRun: () => {
      if (run?.phase === "ready") {
        hapticSelection();
        void sign(run, nextSignal());
      }
    },
    isPreparing,
    run,
    start: async (
      owner: Address,
      build: () => Promise<GuardedStep[]>,
      onDone: (hash: Hex | null) => void
    ) => {
      if (isPreparing || run) {
        return;
      }

      hapticSelection();
      setIsPreparing(true);
      const signal = nextSignal();

      try {
        const steps = await build();

        if (!signal.aborted && steps.length > 0) {
          await sign(
            { index: 0, onDone, owner, phase: "signing", steps },
            signal
          );
        }
      } catch (error) {
        if (!signal.aborted) {
          if (error instanceof StockLoanChangedError) {
            toast.error(t("stockLoan.changed"), { id: "error" });
          } else {
            errorToast(error);
          }
        }
      } finally {
        setIsPreparing(false);
      }
    }
  };
};

export default useSignedSteps;
