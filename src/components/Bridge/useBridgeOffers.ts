import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import type { AmountEntry } from "@/helpers/bridge/amountEntry";
import { type BridgeAsset, isSameAsset } from "@/helpers/bridge/assets";
import {
  type BridgeValue,
  bridgeCost,
  estimateReceiveUnits
} from "@/helpers/bridge/cost";
import { toUnits } from "@/helpers/bridge/format";
import { findGasZipLimit } from "@/helpers/bridge/gasZipLimit";
import {
  type BridgeProviderId,
  type BridgeQuote,
  isAcrossEligibleRoute,
  isGasZipEligibleRoute,
  isRelayEligibleRoute,
  oneQuotePerCarrier,
  sortBridgeQuotes
} from "@/helpers/bridge/quotes";
import type { BridgeSettings } from "@/helpers/bridge/settings";
import { parseAmountInput } from "@/helpers/bridge/validation";
import { QUOTE_ONLY_ADDRESS } from "@/helpers/quoteOnlyAddress";
import type { OfferLine } from "./BridgeDetails";
import type useBridgeLists from "./useBridgeLists";
import { type BridgeQuoteRequest, useBridgeQuotes } from "./useBridgeQuotes";

/** How long the most a route carries is taken for granted. */
const LIMIT_AGE_MS = 5 * 60_000;
/** When none was found: the carrier may only have been out for a moment. */
const NO_LIMIT_AGE_MS = 20_000;
/** Who can bring coins for the other network's fee along. */
const TOP_UP_CARRIERS: ReadonlySet<BridgeProviderId> = new Set([
  "lifi",
  "relay"
]);

/** What the last answer said, to go by until the next one is there. */
interface LastAnswer {
  cost: BridgeValue | null;
  offers: OfferLine[];
  pairKey: string;
  quote: BridgeQuote;
  rate: number;
}

const toRaw = (units: number, decimals: number): bigint | null => {
  if (!(Number.isFinite(units) && units > 0)) {
    return null;
  }

  // Twelve figures are more than any price is known to.
  const scale = Math.max(0, 11 - Math.floor(Math.log10(units)));
  const digits = BigInt(Math.round(units * 10 ** scale));

  return decimals >= scale
    ? digits * 10n ** BigInt(decimals - scale)
    : digits / 10n ** BigInt(scale - decimals);
};

/**
 * Who can carry the pair, what each of them asks or leaves, and which one is in
 * use. Until an answer is there it says what it will probably be.
 */
const useBridgeOffers = ({
  entry,
  from,
  isLive,
  isPossible,
  lists: { gasZipChains, isReady, lifiChainIds },
  owner,
  pickedId,
  prices,
  recipient,
  settings,
  slippage,
  to,
  topUpUsd
}: {
  entry: AmountEntry;
  from: BridgeAsset;
  /** Someone is looking at the price: keep it fresh. */
  isLive: boolean;
  /** Nothing in the form keeps it from being sent. */
  isPossible: boolean;
  lists: ReturnType<typeof useBridgeLists>;
  owner: string | null;
  /** Chosen by hand from the list, as long as it is on it. */
  pickedId: string | null;
  prices: { from: number | null; to: number | null };
  recipient: string;
  settings: BridgeSettings;
  slippage: number | null;
  to: BridgeAsset;
  /** Dollars of the other network's own coin to bring along. */
  topUpUsd: number | null;
}) => {
  const isSwap = from.chain.id === to.chain.id;
  const pairKey = [from, to]
    .map(({ chain, token }) => `${chain.id}:${token?.address.toLowerCase()}`)
    .join(">");
  const [last, setLast] = useState<LastAnswer | null>(null);
  const known = last?.pairKey === pairKey ? last : null;

  const { muted, priority } = settings;
  const isTopUp = topUpUsd !== null;
  const carriers = useMemo(() => {
    const found: BridgeProviderId[] = [];
    const route = { fromChainId: from.chain.id, toChainId: to.chain.id };

    if (!(from.token && to.token) || isSameAsset(from, to)) {
      return found;
    }

    if (
      lifiChainIds.has(route.fromChainId) &&
      lifiChainIds.has(route.toChainId)
    ) {
      found.push("lifi");
    }

    if (isRelayEligibleRoute({ ...route, isSwap })) {
      found.push("relay");
    }

    if (
      isAcrossEligibleRoute({
        ...route,
        fromSymbol: from.token.symbol,
        toSymbol: to.token.symbol
      })
    ) {
      found.push("across");
    }

    if (
      isGasZipEligibleRoute({
        ...route,
        fromTokenAddress: from.token.address,
        toNativeTokenAddress: to.chain.nativeToken?.address ?? null,
        toTokenAddress: to.token.address
      }) &&
      gasZipChains?.has(route.toChainId)
    ) {
      found.push("gaszip");
    }

    return found;
  }, [from, gasZipChains, isSwap, lifiChainIds, to]);
  const askable = carriers.filter((carrier) => !muted.includes(carrier));
  const topUpCarriers = askable.filter((carrier) =>
    TOP_UP_CARRIERS.has(carrier)
  );

  const typedSide = entry.side === "from" ? from : to;
  const reading = parseAmountInput(
    entry.coins,
    typedSide.token?.decimals ?? 18
  );
  const typedRaw = reading.kind === "ok" ? reading.value : null;
  const isExactReceipt = entry.side === "to";
  const fromDecimals = from.token?.decimals ?? 18;
  const toDecimals = to.token?.decimals ?? 18;
  const typedUnits =
    typedRaw === null
      ? null
      : toUnits(typedRaw, isExactReceipt ? toDecimals : fromDecimals);

  /** Coins received for one paid, by the last answer or the listed prices. */
  const likelyRate =
    from.token && to.token
      ? estimateReceiveUnits({
          from: from.token,
          lastRate: known?.rate ?? null,
          payUnits: 1,
          to: to.token
        })
      : null;
  // Without any price at all one coin is as good a first question as any.
  const guessRaw =
    isExactReceipt && typedUnits !== null
      ? (toRaw(likelyRate ? typedUnits / likelyRate : 1, fromDecimals) ?? 1n)
      : null;
  const amountRaw = isExactReceipt ? guessRaw : typedRaw;

  const request: BridgeQuoteRequest | null =
    typedRaw !== null &&
    amountRaw !== null &&
    from.token &&
    to.token &&
    slippage !== null &&
    isPossible &&
    askable.length > 0
      ? {
          amountRaw,
          carriers:
            isTopUp && topUpCarriers.length > 0 ? topUpCarriers : askable,
          fromAddress: owner ?? QUOTE_ONLY_ADDRESS,
          fromChainId: from.chain.id,
          fromPriceUsd: gasZipChains?.get(from.chain.id)?.priceUsd ?? null,
          fromTokenAddress: from.token.address,
          priority,
          recipient,
          slippage,
          toChainId: to.chain.id,
          toDecimals,
          toPriceUsd: prices.to,
          topUpRaw:
            topUpUsd !== null && prices.from
              ? toRaw(topUpUsd / prices.from, fromDecimals)
              : null,
          topUpUsd,
          toTokenAddress: to.token.address,
          wantedRaw: isExactReceipt ? typedRaw : null
        }
      : null;

  const { isCutOff, isQuoting, quotes, refresh } = useBridgeQuotes(
    request,
    isLive
  );
  const typedUsd =
    typedUnits === null || prices[entry.side] === null
      ? null
      : typedUnits * (prices[entry.side] ?? 0);
  const ranked = useMemo(() => {
    const able = isTopUp ? quotes.filter(({ gasTopUp }) => gasTopUp) : [];

    return sortBridgeQuotes(
      oneQuotePerCarrier(able.length > 0 ? able : quotes, isExactReceipt),
      priority,
      { isExactReceipt, payUsd: typedUsd }
    );
  }, [isExactReceipt, isTopUp, priority, quotes, typedUsd]);
  const quote = ranked.find(({ id }) => id === pickedId) ?? ranked[0] ?? null;

  const isWaiting = request
    ? isQuoting
    : typedRaw !== null && !isReady && isPossible && slippage !== null;
  const isEstimate = isWaiting && quote === null;
  const hasNoRoute =
    typedRaw !== null &&
    isPossible &&
    slippage !== null &&
    from.token !== null &&
    to.token !== null &&
    !isWaiting &&
    quote === null;

  // Gas.zip alone carries this pair, and not this much of it: how much, then?
  const { data: knownLimit, isLoading: isFindingLimit } = useQuery({
    enabled:
      hasNoRoute &&
      !isCutOff &&
      prices.from !== null &&
      askable.length === 1 &&
      askable[0] === "gaszip",
    queryFn: () =>
      findGasZipLimit({
        address: owner ?? QUOTE_ONLY_ADDRESS,
        fromChainId: from.chain.id,
        priceUsd: prices.from ?? 0,
        toChainId: to.chain.id
      }),
    queryKey: ["bridge", "limit", pairKey],
    staleTime: ({ state }) => (state.data ? LIMIT_AGE_MS : NO_LIMIT_AGE_MS)
  });
  const limit =
    hasNoRoute && knownLimit && amountRaw !== null && amountRaw > knownLimit
      ? knownLimit
      : null;

  const worthOf = (option: BridgeQuote): BridgeValue | null =>
    from.token && to.token
      ? bridgeCost({
          from: from.token,
          offers: ranked,
          quote: option,
          to: to.token
        })
      : null;
  const value = quote && worthOf(quote);
  const offers: OfferLine[] = ranked.map((option) => ({
    costUsd: worthOf(option)?.usd ?? null,
    quote: option
  }));
  const payUnits = quote
    ? toUnits(quote.payRaw, fromDecimals)
    : isExactReceipt
      ? typedUnits !== null && likelyRate && !hasNoRoute
        ? typedUnits / likelyRate
        : null
      : typedUnits;
  const receiveUnits = quote
    ? toUnits(quote.receiveRaw, quote.receiveDecimals)
    : isExactReceipt
      ? typedUnits
      : isEstimate && typedUnits !== null && likelyRate
        ? typedUnits * likelyRate
        : null;

  const rate =
    quote && payUnits && receiveUnits ? receiveUnits / payUnits : null;
  useEffect(() => {
    if (quote && rate) {
      setLast({ cost: value, offers, pairKey, quote, rate });
    }
    // The rest follows from the answers and changes only with them.
  }, [pairKey, quote, ranked, rate]);

  const paidUsd =
    payUnits !== null && prices.from !== null ? payUnits * prices.from : null;

  return {
    /** What was typed, whichever side it is on. */
    amountRaw: typedRaw,
    /** Of the answer, or what it will probably be until it is there. */
    cost:
      value ??
      (isEstimate && known?.cost && paidUsd !== null
        ? {
            percent: known.cost.percent,
            usd: (paidUsd * known.cost.percent) / 100
          }
        : null),
    costParts:
      value?.parts ?? (isEstimate ? (known?.cost?.parts ?? null) : null),
    hasNoRoute,
    isCutOff,
    isEstimate,
    isExactReceipt,
    isFindingLimit,
    isSwap,
    isWaiting,
    limit,
    offers: offers.length > 0 || !isEstimate ? offers : (known?.offers ?? []),
    pairKey,
    payUnits,
    payUsd: value?.paidUsd ?? paidUsd,
    quote,
    /** Coins received for one paid. */
    rate: rate ?? (isEstimate ? likelyRate : null),
    receiveUnits,
    receiveUsd:
      value?.receivedUsd ??
      (receiveUnits !== null && prices.to !== null
        ? receiveUnits * prices.to
        : null),
    refresh,
    shownQuote: quote ?? (isEstimate ? (known?.quote ?? null) : null),
    /** Someone who can carry it brings coins for the fee along, if asked. */
    takesTopUp: topUpCarriers.length > 0,
    value
  };
};

export default useBridgeOffers;
