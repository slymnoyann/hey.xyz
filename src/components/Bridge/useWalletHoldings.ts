import { useEffect, useRef, useState } from "react";
import type { Address } from "viem";
import {
  type NetworkHoldings,
  type NetworkQuestion,
  readWalletHoldings,
  useWalletHoldingsStore
} from "@/helpers/bridge/walletHoldings";
import { onPageReturn } from "@/helpers/onPageReturn";

/** Asked this recently, a network has nothing new to say. */
const JUST_ASKED_MS = 5_000;
/** Coming back to a page is several events at once. */
const SAME_RETURN_MS = 1_000;
/** How often what is held is counted again while someone is looking at it. */
const RECOUNT_MS = 10_000;

/** Nobody's wallet, or one that is only about to be read. */
const NOTHING: ReadonlyMap<number, NetworkHoldings> = new Map();

/**
 * What the wallet holds on each of these networks, live: read when the list
 * opens, whenever the reader comes back to it, and every ten seconds where there
 * is something to count.
 */
const useWalletHoldings = ({
  account,
  chainId,
  isReady,
  questions
}: {
  account: Address | null;
  /** The network that is looked at, counted again even if it holds nothing. */
  chainId: number | null;
  /** The questions name the tokens of the networks by now. */
  isReady: boolean;
  questions: readonly NetworkQuestion[];
}) => {
  const holdings = useWalletHoldingsStore();
  const latestRef = useRef({ chainId, questions });
  latestRef.current = { chainId, questions };
  const [countedFor, setCountedFor] = useState<Address | null>(null);

  useEffect(() => {
    if (!account) {
      return;
    }

    void readWalletHoldings(account, questions, JUST_ASKED_MS).then(() => {
      if (isReady) {
        setCountedFor(account);
      }
    });
  }, [account, isReady, questions]);

  useEffect(() => {
    if (!account) {
      return;
    }

    const recount = () => {
      const { networks } = useWalletHoldingsStore.getState();

      if (document.visibilityState === "visible") {
        void readWalletHoldings(
          account,
          latestRef.current.questions.filter(
            (question) =>
              question.chainId === latestRef.current.chainId ||
              (networks.get(question.chainId)?.tokens.length ?? 0) > 0
          ),
          JUST_ASKED_MS
        );
      }
    };
    const timer = window.setInterval(recount, RECOUNT_MS);
    const stop = onPageReturn(() =>
      readWalletHoldings(account, latestRef.current.questions, SAME_RETURN_MS)
    );

    return () => {
      window.clearInterval(timer);
      stop();
    };
  }, [account]);

  const networks =
    account?.toLowerCase() === holdings.account ? holdings.networks : NOTHING;

  return {
    /** Every network has had its say, or its time to. */
    isCounted: account !== null && countedFor === account,
    /** What an earlier visit left is still being gone over. */
    isCounting:
      countedFor !== account ||
      [...networks.values()].some(
        ({ readAt, tokens }) => readAt === null && tokens.length > 0
      ),
    networks
  };
};

export default useWalletHoldings;
