import { isSameCoin } from "@/helpers/bridge/assets";
import type { BridgeQuote } from "@/helpers/bridge/quotes";
import type { LifiToken } from "@/helpers/lifi/types";

/** What a transfer takes, all fees and the price it is made at. */
export interface BridgeCost {
  /** Share of what is paid, 0.4 for 0.4%. */
  percent: number;
  usd: number;
}

/** What a cost is made of. Null where nobody has said how much it is. */
export interface BridgeCostParts {
  /** What the carrier keeps. */
  carrierUsd: number | null;
  /** Fee and price in one, from a carrier that does not tell them apart. */
  mixedUsd: number | null;
  /** What the sending network takes, on top and out of the wallet. */
  networkUsd: number | null;
  /** What is left of the difference: the price itself. */
  priceUsd: number | null;
}

/** Both sides at the prices of one moment, and the difference. */
export interface BridgeValue extends BridgeCost {
  paidUsd: number;
  parts: BridgeCostParts;
  receivedUsd: number;
}

export type BridgeCostTone = "danger" | "plain" | "warning";

const WARNING_PERCENT = 1;
const DANGER_PERCENT = 3;
/** Three percent of a coffee is not a warning. */
const DANGER_USD = 1;

export const priceOf = (token: LifiToken | null): number | null => {
  const price = Number(token?.priceUSD ?? Number.NaN);

  return Number.isFinite(price) && price > 0 ? price : null;
};

/**
 * What sending costs on the network it leaves from. Carriers send much the same
 * transaction, so one that does not say goes by what the others say.
 */
const networkFee = (
  quote: BridgeQuote,
  others: readonly BridgeQuote[]
): number | null => {
  if (quote.gasUsd !== null) {
    return quote.gasUsd;
  }

  const known = others.flatMap(({ gasUsd }) => gasUsd ?? []);

  return known.length > 0 ? Math.max(...known) : null;
};

/**
 * Paid less received, in dollars, and the network's fee. The same coin is simply
 * counted. A trade needs both sides at the prices of one moment, which the
 * provider's own answer has; the token lists stand in where it does not.
 */
export const bridgeCost = ({
  from,
  offers = [],
  quote,
  to
}: {
  from: LifiToken;
  /** The other answers for the same transfer. */
  offers?: readonly BridgeQuote[];
  quote: BridgeQuote;
  to: LifiToken;
}): BridgeValue | null => {
  const fromPrice = priceOf(from);
  const toPrice = priceOf(to);
  const payUnits = Number(quote.payRaw) / 10 ** from.decimals;
  const receiveUnits = Number(quote.receiveRaw) / 10 ** quote.receiveDecimals;
  let paid: number | null = null;
  let received: number | null = null;

  if (isSameCoin(from, to) && fromPrice !== null) {
    paid = payUnits * fromPrice;
    received = receiveUnits * fromPrice;
  } else if (quote.paidUsd !== null && quote.receiveUsd !== null) {
    paid = quote.paidUsd;
    received = quote.receiveUsd;
  } else if (fromPrice !== null && toPrice !== null) {
    paid = payUnits * fromPrice;
    received = receiveUnits * toPrice;
  }

  if (!(paid && paid > 0) || received === null) {
    return null;
  }

  // Coins for the network fee that come along are no cost: they arrive too.
  const loss = Math.max(0, paid - received - (quote.gasTopUp?.usd ?? 0));
  const networkUsd = networkFee(quote, offers);
  // The same coin has no price to lose on: whatever is missing is the fee.
  const carrierUsd = isSameCoin(from, to)
    ? loss
    : quote.feeUsd === null
      ? null
      : Math.min(quote.feeUsd, loss);
  const usd = loss + (networkUsd ?? 0);

  return {
    paidUsd: paid,
    parts: {
      carrierUsd,
      mixedUsd: carrierUsd === null ? loss : null,
      networkUsd,
      priceUsd:
        carrierUsd === null || isSameCoin(from, to) ? null : loss - carrierUsd
    },
    percent: (usd / paid) * 100,
    receivedUsd: received,
    usd
  };
};

export const bridgeCostTone = (cost: BridgeCost | null): BridgeCostTone =>
  cost === null || cost.percent < WARNING_PERCENT
    ? "plain"
    : cost.percent >= DANGER_PERCENT && cost.usd >= DANGER_USD
      ? "danger"
      : "warning";

/**
 * What probably comes back, until a provider has said so: the last answer's rate
 * for the same pair, or the listed prices.
 */
export const estimateReceiveUnits = ({
  from,
  lastRate,
  payUnits,
  to
}: {
  from: LifiToken;
  lastRate: number | null;
  payUnits: number;
  to: LifiToken;
}): number | null => {
  if (lastRate !== null) {
    return payUnits * lastRate;
  }

  const fromPrice = priceOf(from);
  const toPrice = priceOf(to);

  return fromPrice !== null && toPrice !== null
    ? (payUnits * fromPrice) / toPrice
    : null;
};
