import { useCallback, useEffect, useRef, useState } from "react";
import { fetchAcrossQuote } from "@/helpers/across/api";
import { isCutOff } from "@/helpers/bridge/isCutOff";
import { quoteForReceipt } from "@/helpers/bridge/quoteForReceipt";
import {
  type BridgeProviderId,
  type BridgeQuote,
  type BridgeRoutePreference,
  fromAcrossQuote,
  fromGasZipQuote,
  fromLifiQuote,
  fromRelayQuote
} from "@/helpers/bridge/quotes";
import { fetchGasZipQuote } from "@/helpers/gaszip/api";
import { fetchLifiQuote } from "@/helpers/lifi/api";
import { isLifiNativeToken } from "@/helpers/lifi/types";
import { fetchRelayBridgeQuote } from "@/helpers/relay/bridgeApi";

/** Long enough to type the next digit. */
const TYPING_PAUSE_MS = 350;
/** How long the first answer waits for a better one before it counts. */
const PATIENCE_MS = 900;
/** An open page left alone stops asking after this many renewals. */
const MAX_RENEWALS = 10;
/** A cheapest route that takes this long has a quicker one asked for as well. */
const SLOW_SECONDS = 90;

/** LI.FI's keys for the carriers that are asked directly. */
const LIFI_KEYS: Partial<Record<BridgeProviderId, string>> = {
  across: "across",
  gaszip: "gasZipBridge",
  relay: "relaydepository"
};

export interface BridgeQuoteRequest {
  /** What is paid; only a first guess at it where `wantedRaw` is set. */
  amountRaw: bigint;
  /** Who can carry this pair; the others are not asked. */
  carriers: readonly BridgeProviderId[];
  fromAddress: string;
  fromChainId: number;
  /** Gas.zip's own price of the paying coin, to weigh its answer with. */
  fromPriceUsd: number | null;
  fromTokenAddress: string;
  priority: BridgeRoutePreference;
  recipient: string;
  slippage: number;
  toChainId: number;
  toDecimals: number;
  toPriceUsd: number | null;
  toTokenAddress: string;
  /** Smallest units of what is paid that become the other network's own coin. */
  topUpRaw: bigint | null;
  /** The same in dollars. */
  topUpUsd: number | null;
  /** What has to arrive, or null where what is paid is what was typed. */
  wantedRaw: bigint | null;
}

type Ask = (payRaw: bigint) => Promise<BridgeQuote | null>;

const askLifi =
  (request: BridgeQuoteRequest, order: "CHEAPEST" | "FASTEST"): Ask =>
  async (payRaw) => {
    const quote = await fetchLifiQuote({
      denyBridges: request.carriers.flatMap(
        (carrier) => LIFI_KEYS[carrier] ?? []
      ),
      fromAddress: request.fromAddress,
      fromAmount: payRaw.toString(),
      fromAmountForGas: request.topUpRaw?.toString(),
      fromChain: request.fromChainId,
      fromToken: request.fromTokenAddress,
      order,
      slippage: request.slippage,
      toAddress: request.recipient,
      toChain: request.toChainId,
      toToken: request.toTokenAddress
    });

    return quote && fromLifiQuote(quote);
  };

const askRelay =
  (request: BridgeQuoteRequest): Ask =>
  async (payRaw) => {
    const quote = await fetchRelayBridgeQuote(
      {
        amount: payRaw.toString(),
        destinationChainId: request.toChainId,
        destinationCurrency: request.toTokenAddress,
        originChainId: request.fromChainId,
        originCurrency: request.fromTokenAddress,
        recipient: request.recipient,
        slippageBps: Math.round(request.slippage * 10_000),
        topupGasAmount: request.topUpUsd
          ? Math.round(request.topUpUsd * 1e6).toString()
          : undefined,
        user: request.fromAddress,
        wantedOut: request.wantedRaw?.toString()
      },
      request.toDecimals
    );

    return quote && fromRelayQuote(quote, payRaw);
  };

const askAcross =
  (request: BridgeQuoteRequest): Ask =>
  async (payRaw) => {
    const quote = await fetchAcrossQuote(
      {
        amount: payRaw.toString(),
        destinationChainId: request.toChainId,
        isNative: isLifiNativeToken(request.fromTokenAddress),
        originChainId: request.fromChainId,
        outputToken: request.toTokenAddress,
        recipient: request.recipient,
        token: request.fromTokenAddress
      },
      request.toDecimals
    );

    return quote && fromAcrossQuote(quote, request.toPriceUsd);
  };

const askGasZip =
  (request: BridgeQuoteRequest): Ask =>
  async (payRaw) => {
    const quote = await fetchGasZipQuote({
      depositChainId: request.fromChainId,
      depositWei: payRaw.toString(),
      fromAddress: request.fromAddress,
      outboundChainId: request.toChainId,
      toAddress: request.recipient
    });

    return (
      quote &&
      fromGasZipQuote(quote, {
        decimals: request.toDecimals,
        paidPriceUsd: request.fromPriceUsd,
        priceUsd: request.toPriceUsd
      })
    );
  };

/** Asks one carrier, and hands on each answer as soon as it is there. */
const askCarrier = async (
  carrier: BridgeProviderId,
  request: BridgeQuoteRequest,
  onQuote: (quote: BridgeQuote) => void
): Promise<void> => {
  const find = (ask: Ask) =>
    request.wantedRaw === null
      ? ask(request.amountRaw)
      : quoteForReceipt({
          ask,
          firstPay: request.amountRaw,
          wanted: request.wantedRaw
        });
  const hand = (quote: BridgeQuote | null) => {
    if (quote) {
      onQuote(quote);
    }
  };

  if (carrier !== "lifi") {
    const ask =
      carrier === "relay"
        ? askRelay
        : carrier === "across"
          ? askAcross
          : askGasZip;

    hand(await find(ask(request)));
    return;
  }

  const order = request.priority === "FASTEST" ? "FASTEST" : "CHEAPEST";
  const quote = await find(askLifi(request, order));

  hand(quote);

  if (order === "CHEAPEST" && (quote?.durationSeconds ?? 0) >= SLOW_SECONDS) {
    hand(await find(askLifi(request, "FASTEST")));
  }
};

/** What makes it another question. Prices drift without changing it. */
const requestKey = ({
  amountRaw,
  fromPriceUsd: _fromPrice,
  toPriceUsd: _toPrice,
  topUpRaw: _topUp,
  wantedRaw,
  ...question
}: BridgeQuoteRequest): string =>
  JSON.stringify({
    ...question,
    // The guess at a price is no part of the question that asks for it.
    amount: wantedRaw === null ? amountRaw.toString() : null,
    wanted: wantedRaw?.toString() ?? null
  });

interface Answer {
  isComplete: boolean;
  /** Not one of them could be reached. */
  isCutOff: boolean;
  key: string;
  quotes: BridgeQuote[];
  round: number;
}

export interface BridgeQuotesResult {
  /** Nobody could be asked, which is not the same as nobody carrying it. */
  isCutOff: boolean;
  /** An answer is still expected; `quotes` may already hold a first one. */
  isQuoting: boolean;
  /** Only ever for the request passed in. */
  quotes: BridgeQuote[];
  refresh: () => void;
}

/**
 * Asks every provider that can carry the pair at once. The first answer shows as
 * soon as it is there and gives way to a better one; the slowest provider no
 * longer holds up the figure. A finished answer is renewed when its time is up,
 * and stays in place until the new one is complete.
 */
export const useBridgeQuotes = (
  request: BridgeQuoteRequest | null,
  /** Someone is looking at the price: keep it fresh. */
  isLive: boolean
): BridgeQuotesResult => {
  const key = request && requestKey(request);
  const requestRef = useRef(request);
  requestRef.current = request;
  const [round, setRound] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const answeredKeyRef = useRef<string | null>(null);
  const renewalsRef = useRef(0);

  const refresh = useCallback(() => {
    renewalsRef.current = 0;
    setRound((current) => current + 1);
  }, []);

  useEffect(() => {
    const asked = requestRef.current;

    if (!(key && asked)) {
      answeredKeyRef.current = null;
      setAnswer(null);
      return;
    }

    const isRenewal = answeredKeyRef.current === key;
    let isStopped = false;
    let patience = 0;

    if (!isRenewal) {
      renewalsRef.current = 0;
    }

    const typing = window.setTimeout(
      () => {
        const quotes: BridgeQuote[] = [];
        let lost = 0;
        let isOver = false;
        const show = (isComplete: boolean) => {
          if (isStopped) {
            return;
          }

          if (isComplete) {
            window.clearTimeout(patience);
            answeredKeyRef.current = key;
            isOver = true;
          }

          setAnswer((current) => ({
            // One that comes after the wait is over is welcome all the same.
            isComplete:
              isComplete ||
              (current?.key === key &&
                current.round === round &&
                current.isComplete),
            isCutOff: quotes.length === 0 && lost === asked.carriers.length,
            key,
            quotes: [...quotes],
            round
          }));
        };

        const answers = asked.carriers.map((carrier) =>
          askCarrier(carrier, asked, (quote) => {
            quotes.push(quote);

            // Once all that was waited for is there, a late one joins at once.
            if (!isRenewal || isOver) {
              show(false);
            }

            patience ||= window.setTimeout(() => show(true), PATIENCE_MS);
          }).catch((error: unknown) => {
            lost += Number(isCutOff(error));
          })
        );

        void Promise.all(answers).then(() => show(true));
      },
      isRenewal ? 0 : TYPING_PAUSE_MS
    );

    return () => {
      isStopped = true;
      window.clearTimeout(typing);
      window.clearTimeout(patience);
    };
  }, [key, round]);

  const isCurrent = answer !== null && answer.key === key;
  const isComplete = isCurrent && answer.round === round && answer.isComplete;
  const expiresAt =
    isComplete && isLive && answer.quotes.length > 0
      ? Math.min(...answer.quotes.map((quote) => quote.expiresAt))
      : null;

  useEffect(() => {
    if (expiresAt === null) {
      return;
    }

    const renew = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() >= expiresAt &&
        renewalsRef.current < MAX_RENEWALS
      ) {
        renewalsRef.current += 1;
        setRound((current) => current + 1);
      }
    };
    const timer = window.setTimeout(
      renew,
      Math.max(0, expiresAt - Date.now()) + 50
    );

    // A tab in the background waits until someone is back.
    document.addEventListener("visibilitychange", renew);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", renew);
    };
  }, [expiresAt]);

  return {
    isCutOff: isComplete && answer.isCutOff,
    isQuoting: key !== null && !isComplete,
    quotes: isCurrent ? answer.quotes : [],
    refresh
  };
};
