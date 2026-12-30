import { useCallback, useEffect, useRef, useState } from "react";
import type { BridgeQuote } from "@/helpers/bridge/quotes";
import { trackBridgeTransfers } from "@/helpers/bridge/trackTransfers";
import {
  type BridgeRecord,
  type BridgeTransfer,
  type BridgeTransferState,
  isSettledOnSend
} from "@/helpers/bridge/transferRecord";
import isUserRejectedError from "@/helpers/isUserRejectedError";
import { getStoredTranslator } from "@/i18n/getStoredTranslator";
import { translateErrorMessage } from "@/i18n/translateErrorMessage";
import useWalletRequestStore from "@/store/non-persisted/wallet/useWalletRequestStore";
import {
  bridgeTransferStore,
  useBridgeTransferStore
} from "@/store/persisted/useBridgeTransferStore";

/** What the wallet is being asked for. */
type BridgePhase = "approve" | "idle" | "send" | "switch";

export type BridgeStage =
  | "arrived"
  | "failed"
  | "moving"
  | "refunded"
  | "stale"
  | "wallet";

/** Everything known of a transfer before the wallet has sent it. */
export type BridgeDraft = Omit<BridgeTransfer, "hash" | "sentAt">;

export interface BridgeRun {
  draft: BridgeDraft;
  /** Why it failed, in the wallet's own words. */
  error: string | null;
  hash: string | null;
  /** Of the kept record; null until the wallet has sent it. */
  id: string | null;
  includesApproval: boolean;
  phase: BridgePhase;
  receivingUrl: string | null;
  sendingUrl: string | null;
  sentAt: number | null;
  stage: BridgeStage;
  /** How long it took, where that was seen from start to end. */
  tookSeconds: number | null;
}

export const STAGE_OF: Record<BridgeTransferState, BridgeStage> = {
  DONE: "arrived",
  FAILED: "failed",
  PENDING: "moving",
  REFUNDED: "refunded",
  STALE: "stale"
};

const needsApproval = (quote: BridgeQuote): boolean =>
  (quote.provider === "lifi" && Boolean(quote.raw.approvalAddress)) ||
  (quote.provider === "relay" &&
    quote.raw.steps.some((step) => step.id === "approve")) ||
  (quote.provider === "across" && !quote.raw.isNative);

const execute = async (
  quote: BridgeQuote,
  onPhase: (phase: BridgePhase) => void
): Promise<string> => {
  switch (quote.provider) {
    case "across": {
      const { executeAcrossQuote } = await import("@/helpers/across/execute");
      return executeAcrossQuote(quote.raw, onPhase);
    }
    case "gaszip": {
      const { executeGasZipQuote } = await import("@/helpers/gaszip/execute");
      return executeGasZipQuote(quote.raw, onPhase);
    }
    case "relay": {
      const { executeRelayQuote } = await import("@/helpers/relay/execute");
      return executeRelayQuote(quote.raw, onPhase);
    }
    default: {
      const { executeLifiQuote } = await import("@/helpers/lifi/execute");
      return executeLifiQuote(quote.raw, onPhase);
    }
  }
};

/** Only what we have words for; anything else says nothing to a reader. */
const readableError = (error: unknown): string | null => {
  const message = error instanceof Error ? error.message : "";
  const translated = translateErrorMessage(message);

  return translated === message ||
    translated === getStoredTranslator()("common.errors.somethingWentWrong")
    ? null
    : translated;
};

const runOf = (record: BridgeRecord): BridgeRun => ({
  draft: record,
  error: null,
  hash: record.hash,
  id: record.id,
  includesApproval: false,
  phase: "send",
  receivingUrl: record.receivingUrl,
  sendingUrl: record.sendingUrl,
  sentAt: record.sentAt,
  stage: STAGE_OF[record.state],
  tookSeconds: record.tookSeconds
});

/**
 * One transfer from the wallet to its end. Until the wallet has sent it, it is
 * only this screen's; from then on it is a kept record that is followed from
 * anywhere, and this is a look at it.
 */
const useBridgeTransfer = ({
  canResume,
  isMine,
  onArrived,
  openId
}: {
  /** Nothing has been filled in yet that a transfer found again would cover. */
  canResume: boolean;
  /** Whether a wallet is the reader's: another one's transfer stays unseen. */
  isMine: (owner: string) => boolean;
  onArrived: () => void;
  /** A transfer to look at right away, from a notice or a link to it. */
  openId: string | null;
}) => {
  const { transfers } = useBridgeTransferStore();
  const [attempt, setAttempt] = useState<BridgeRun | null>(null);
  // Undefined until someone has chosen: then one on its way is shown again.
  const [shownId, setShownId] = useState<string | null | undefined>(
    openId ?? undefined
  );
  const isBusyRef = useRef(false);

  const mine = transfers.filter(({ owner }) => isMine(owner));
  const resumed =
    shownId === undefined && canResume
      ? mine.find(({ isAside, state }) => state === "PENDING" && !isAside)
      : undefined;
  const shown = shownId ? mine.find(({ id }) => id === shownId) : resumed;
  const run = attempt ?? (shown ? runOf(shown) : null);

  // The first render that knows whose it is takes it over.
  const resumedId = resumed?.id;
  useEffect(() => {
    if (resumedId) {
      setShownId(resumedId);
    }
  }, [resumedId]);

  useEffect(() => {
    trackBridgeTransfers();

    return bridgeTransferStore.subscribe(trackBridgeTransfers);
  }, []);

  // What has been looked at to its end is not news any more.
  const endedId = shown && shown.state !== "PENDING" ? shown.id : null;
  const isSeen = shown?.isSeen;
  useEffect(() => {
    if (endedId && !isSeen) {
      bridgeTransferStore.getState().updateTransfer(endedId, { isSeen: true });
    }
  }, [endedId, isSeen]);

  const arrivals = mine.filter(({ state }) => state === "DONE").length;
  const arrivalsRef = useRef(arrivals);
  const onArrivedRef = useRef(onArrived);
  onArrivedRef.current = onArrived;
  useEffect(() => {
    if (arrivals > arrivalsRef.current) {
      onArrivedRef.current();
    }

    arrivalsRef.current = arrivals;
  }, [arrivals]);

  const start = useCallback(
    async (
      draft: BridgeDraft,
      quote: BridgeQuote
    ): Promise<"failed" | "rejected" | "sent"> => {
      if (isBusyRef.current) {
        return "failed";
      }

      isBusyRef.current = true;
      setShownId(null);
      setAttempt({
        draft,
        error: null,
        hash: null,
        id: null,
        includesApproval: needsApproval(quote),
        phase: "idle",
        receivingUrl: null,
        sendingUrl: null,
        sentAt: null,
        stage: "wallet",
        tookSeconds: null
      });

      // Proof of its own that it has arrived, should its carrier lose sight of
      // it. Read while the wallet is open; the transfer does not wait for it.
      const holdings = isSettledOnSend(draft)
        ? null
        : import("@/helpers/bridge/arrivalEvidence")
            .then(({ readHoldingsBefore }) => readHoldingsBefore(draft))
            .catch(() => null);

      try {
        const hash = await execute(quote, (phase) =>
          setAttempt((current) => current && { ...current, phase })
        );

        bridgeTransferStore
          .getState()
          .addTransfer({ ...draft, hash, sentAt: Date.now() });
        void holdings?.then((known) => {
          if (known) {
            bridgeTransferStore.getState().updateTransfer(hash, known);
          }
        });
        setShownId(hash);
        setAttempt(null);
        // Found on the network rather than reported by the wallet: the question
        // to it would stay open.
        useWalletRequestStore.setState({ request: null });

        return "sent";
      } catch (error) {
        // Declining in the wallet is not a failed transfer.
        if (isUserRejectedError(error)) {
          setAttempt(null);
          return "rejected";
        }

        setAttempt(
          (current) =>
            current && {
              ...current,
              error: readableError(error),
              stage: "failed"
            }
        );

        return "failed";
      } finally {
        isBusyRef.current = false;
      }
    },
    []
  );

  /** Back to the form. What is on its way goes on in a line of its own. */
  const dismiss = useCallback(() => {
    const { transfers: all, updateTransfer } = bridgeTransferStore.getState();
    const left = all.find(({ id }) => id === shown?.id);

    if (left && !left.isAside) {
      updateTransfer(left.id, { isAside: true });
    }

    setAttempt(null);
    setShownId(null);
  }, [shown?.id]);

  const open = useCallback((id: string) => {
    setAttempt(null);
    setShownId(id);
  }, []);

  return { dismiss, mine, open, run, start };
};

export default useBridgeTransfer;
