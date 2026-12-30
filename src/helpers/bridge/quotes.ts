import type { AcrossBridgeRaw } from "@/helpers/across/types";
import {
  isGasZipDepositChain,
  isGasZipOutboundChain
} from "@/helpers/gaszip/chains";
import type { GasZipQuote } from "@/helpers/gaszip/types";
import {
  isLifiNativeToken,
  LIFI_QUOTE_MAX_AGE_MS,
  type LifiCost,
  type LifiQuote
} from "@/helpers/lifi/types";
import type { RelayBridgeRaw } from "@/helpers/relay/types";

export type BridgeProviderId = "across" | "gaszip" | "lifi" | "relay";

/** Most coins, least time, or the two weighed against each other. */
export type BridgeRoutePreference = "BEST" | "CHEAPEST" | "FASTEST";

/** Coins for the network fee that come along, on the other side. */
export interface BridgeGasTopUp {
  /** Smallest units of that network's own coin; null where only its worth is known. */
  raw: bigint | null;
  usd: number;
}

interface BridgeQuoteBase {
  durationSeconds: number | null;
  expiresAt: number;
  feeUsd: number | null;
  gasTopUp: BridgeGasTopUp | null;
  /** What the network takes for sending it, on top and out of the wallet. */
  gasUsd: number | null;
  /** Who carries it in the end: LI.FI's Relay and Relay itself are one. */
  id: string;
  logo: string | null;
  minimumRaw: bigint | null;
  /** What is paid, at the prices the same answer values the receipt with. */
  paidUsd: number | null;
  /** Smallest units of what this answer was given for. */
  payRaw: bigint;
  priceImpactPercent: number | null;
  quotedAt: number;
  receiveDecimals: number;
  receiveRaw: bigint;
  receiveUsd: number | null;
  viaLabel: string;
}

export interface LifiBridgeQuote extends BridgeQuoteBase {
  provider: "lifi";
  raw: LifiQuote;
}

export interface GasZipBridgeQuote extends BridgeQuoteBase {
  provider: "gaszip";
  raw: GasZipQuote;
}

export interface RelayBridgeQuote extends BridgeQuoteBase {
  provider: "relay";
  raw: RelayBridgeRaw;
}

export interface AcrossBridgeQuote extends BridgeQuoteBase {
  provider: "across";
  raw: AcrossBridgeRaw;
}

export type BridgeQuote =
  | AcrossBridgeQuote
  | GasZipBridgeQuote
  | LifiBridgeQuote
  | RelayBridgeQuote;

const RELAY_QUOTE_MAX_AGE_MS = 60_000;
const ACROSS_QUOTE_MAX_AGE_MS = 60_000;
const RELAY_PINNED_SLIPPAGE_BPS = 50n;

/** LI.FI's names for carriers that are asked directly as well. */
const LIFI_TOOL_CARRIERS: Record<string, BridgeProviderId> = {
  across: "across",
  gasZipBridge: "gaszip",
  relaydepository: "relay"
};

const CARRIER_NAMES: Record<BridgeProviderId, string> = {
  across: "Across",
  gaszip: "Gas.zip",
  lifi: "LI.FI",
  relay: "Relay"
};

const LIFI_ICONS =
  "https://raw.githubusercontent.com/lifinance/types/main/src/assets/icons/bridges";

const CARRIER_LOGOS: Record<BridgeProviderId, string> = {
  across: `${LIFI_ICONS}/across.svg`,
  gaszip: `${LIFI_ICONS}/gaszip.svg`,
  lifi: `${LIFI_ICONS}/lifi.svg`,
  relay: `${LIFI_ICONS}/relay.svg`
};

/** "StargateV2 (Fast mode)" without the version, which says nothing here. */
const plainToolName = (name: string): string =>
  name.replace(/V\d+(?=\s*\(|$)/, "").trim() || name;

/** Same-asset symbols Across will relay. ETH and WETH stay distinct routes. */
const ACROSS_SYMBOLS = new Set(["DAI", "ETH", "USDC", "USDT", "WBTC", "WETH"]);

export const toFiniteNumber = (
  value: string | number | null | undefined
): number | null => {
  if (value === null || value === undefined) {
    return null;
  }

  const numeric = typeof value === "number" ? value : Number(value);

  return Number.isFinite(numeric) ? numeric : null;
};

const parseRaw = (value: string | null | undefined): bigint | null => {
  if (!value || !/^[0-9]+$/.test(value)) {
    return null;
  }

  return BigInt(value);
};

const sumUsdCosts = (costs: LifiCost[]): number | null => {
  let total = 0;
  let found = false;

  for (const cost of costs) {
    const amount = toFiniteNumber(cost.amountUSD);

    if (amount !== null) {
      total += amount;
      found = true;
    }
  }

  return found ? total : null;
};

export const impactPercent = (
  paidUsd: number | null,
  receivedUsd: number | null
): number | null => {
  if (!(paidUsd && paidUsd > 0) || receivedUsd === null) {
    return null;
  }

  return ((receivedUsd - paidUsd) / paidUsd) * 100;
};

export const fromLifiQuote = (quote: LifiQuote): LifiBridgeQuote => {
  const receiveRaw = parseRaw(quote.toAmount) ?? 0n;
  const receiveUsd = toFiniteNumber(quote.toAmountUSD);
  const paidUsd = toFiniteNumber(quote.fromAmountUSD);

  const carrier = LIFI_TOOL_CARRIERS[quote.tool ?? ""];

  return {
    durationSeconds: quote.executionDuration,
    expiresAt: quote.quotedAt + LIFI_QUOTE_MAX_AGE_MS,
    feeUsd: sumUsdCosts(quote.feeCosts),
    gasTopUp:
      quote.gasTopUpUsd === null ? null : { raw: null, usd: quote.gasTopUpUsd },
    gasUsd: sumUsdCosts(quote.gasCosts),
    id: carrier ?? quote.tool ?? "lifi",
    logo: carrier ? CARRIER_LOGOS[carrier] : quote.toolLogoURI,
    minimumRaw: parseRaw(quote.toAmountMin),
    paidUsd,
    payRaw: parseRaw(quote.fromAmount) ?? 0n,
    priceImpactPercent: impactPercent(paidUsd, receiveUsd),
    provider: "lifi",
    quotedAt: quote.quotedAt,
    raw: quote,
    receiveDecimals: quote.toToken.decimals,
    receiveRaw,
    receiveUsd,
    viaLabel: carrier
      ? CARRIER_NAMES[carrier]
      : plainToolName(quote.toolName ?? CARRIER_NAMES.lifi)
  };
};

export const fromGasZipQuote = (
  quote: GasZipQuote,
  target: {
    decimals: number;
    /** Gas.zip's own price of the coin that pays, to match its `usd`. */
    paidPriceUsd?: number | null;
    priceUsd: number | null;
  }
): GasZipBridgeQuote => {
  const receiveRaw = parseRaw(quote.expectedWei) ?? 0n;
  const expectedUnits = Number(receiveRaw) / 10 ** target.decimals;
  const receiveUsd =
    quote.usd ??
    (target.priceUsd !== null && Number.isFinite(expectedUnits)
      ? expectedUnits * target.priceUsd
      : null);
  const paidUsd = target.paidPriceUsd
    ? (Number(quote.depositWei) / 1e18) * target.paidPriceUsd
    : null;

  return {
    durationSeconds: quote.speedSeconds,
    expiresAt: quote.expiresAt,
    feeUsd: null,
    gasTopUp: null,
    gasUsd: null,
    id: "gaszip",
    logo: CARRIER_LOGOS.gaszip,
    minimumRaw: receiveRaw,
    paidUsd,
    payRaw: parseRaw(quote.depositWei) ?? 0n,
    priceImpactPercent: impactPercent(paidUsd, receiveUsd),
    provider: "gaszip",
    quotedAt: quote.quotedAt,
    raw: quote,
    receiveDecimals: target.decimals,
    receiveRaw,
    receiveUsd,
    viaLabel: CARRIER_NAMES.gaszip
  };
};

export const fromRelayQuote = (
  quote: RelayBridgeRaw,
  /** What was asked for, where the answer does not say it itself. */
  askedRaw: bigint
): RelayBridgeQuote => {
  const receiveRaw = parseRaw(quote.amountOut) ?? 0n;

  return {
    durationSeconds: quote.timeEstimateSeconds,
    expiresAt: quote.quotedAt + RELAY_QUOTE_MAX_AGE_MS,
    feeUsd: quote.feeUsd,
    gasTopUp: quote.gasTopUp
      ? { raw: parseRaw(quote.gasTopUp.amount), usd: quote.gasTopUp.usd }
      : null,
    gasUsd: quote.gasUsd,
    id: "relay",
    logo: CARRIER_LOGOS.relay,
    // It pays out less when the price slips, down to this. A proxy from before
    // it named the figure had the tolerance pinned.
    minimumRaw:
      parseRaw(quote.minimumOut) ??
      receiveRaw - (receiveRaw * RELAY_PINNED_SLIPPAGE_BPS) / 10_000n,
    paidUsd: quote.amountInUsd,
    payRaw: parseRaw(quote.amountIn) ?? askedRaw,
    priceImpactPercent: impactPercent(quote.amountInUsd, quote.amountOutUsd),
    provider: "relay",
    quotedAt: quote.quotedAt,
    raw: quote,
    receiveDecimals: quote.receiveDecimals,
    receiveRaw,
    receiveUsd: quote.amountOutUsd,
    viaLabel: CARRIER_NAMES.relay
  };
};

export const fromAcrossQuote = (
  quote: AcrossBridgeRaw,
  priceUsd: number | null
): AcrossBridgeQuote => {
  const receiveRaw = parseRaw(quote.outputAmount) ?? 0n;
  const units = Number(receiveRaw) / 10 ** quote.receiveDecimals;
  const receiveUsd =
    priceUsd !== null && Number.isFinite(units) ? units * priceUsd : null;

  return {
    durationSeconds: quote.estimatedFillTimeSec,
    expiresAt: quote.quotedAt + ACROSS_QUOTE_MAX_AGE_MS,
    feeUsd: null,
    gasTopUp: null,
    gasUsd: null,
    id: "across",
    logo: CARRIER_LOGOS.across,
    minimumRaw: receiveRaw,
    paidUsd: null,
    payRaw: parseRaw(quote.inputAmount) ?? 0n,
    priceImpactPercent: null,
    provider: "across",
    quotedAt: quote.quotedAt,
    raw: quote,
    receiveDecimals: quote.receiveDecimals,
    receiveRaw,
    receiveUsd,
    viaLabel: CARRIER_NAMES.across
  };
};

/**
 * What one paid coin brings. Every answer pays out the same token, so more of it
 * is better; and where the receipt was fixed and each asks for its own price, so
 * is paying less for it. Dollar values are not comparable: each provider prices
 * the token itself, and the one with the higher price for ETH would win with
 * less ETH.
 */
export const quoteRate = (quote: BridgeQuote): number =>
  quote.payRaw > 0n
    ? Number(quote.receiveRaw) /
      10 ** quote.receiveDecimals /
      Number(quote.payRaw)
    : 0;

/**
 * How good an offer is for what was asked. Where the receipt was fixed, a few
 * coins more than that are no bargain: the one that takes the least wins.
 */
export type QuoteWorth = (quote: BridgeQuote) => number;

export const quoteWorth = (isExactReceipt: boolean): QuoteWorth =>
  isExactReceipt
    ? ({ payRaw }) => (payRaw > 0n ? 1 / Number(payRaw) : 0)
    : quoteRate;

const byWorth =
  (worth: QuoteWorth) =>
  (left: BridgeQuote, right: BridgeQuote): number =>
    worth(right) - worth(left) ||
    (right.receiveUsd ?? -1) - (left.receiveUsd ?? -1);

const byDuration = (left: BridgeQuote, right: BridgeQuote): number =>
  (left.durationSeconds ?? Number.MAX_SAFE_INTEGER) -
  (right.durationSeconds ?? Number.MAX_SAFE_INTEGER);

/** What a minute of waiting is worth: three dollars an hour. */
const WAIT_USD_PER_MINUTE = 0.05;
/** Nobody said how long it takes. */
const UNKNOWN_SECONDS = 300;

/**
 * What choosing a route over the most generous one costs, in dollars: what it
 * keeps back, and the wait. Eighteen minutes for two cents is not a bargain, and
 * on a thousand dollars five minutes for three of them may well be.
 */
const routePrice = (
  quote: BridgeQuote,
  worth: QuoteWorth,
  topWorth: number,
  payUsd: number
): number =>
  (topWorth > 0 ? (1 - worth(quote) / topWorth) * payUsd : 0) +
  ((quote.durationSeconds ?? UNKNOWN_SECONDS) / 60) * WAIT_USD_PER_MINUTE;

/** Without dollars to weigh with, as if a hundred were on their way. */
const FALLBACK_PAY_USD = 100;

/** Best first. */
export const sortBridgeQuotes = (
  quotes: BridgeQuote[],
  preference: BridgeRoutePreference,
  {
    isExactReceipt = false,
    payUsd = null
  }: { isExactReceipt?: boolean; payUsd?: number | null } = {}
): BridgeQuote[] => {
  const worth = quoteWorth(isExactReceipt);
  const byMoney = byWorth(worth);

  if (preference === "FASTEST") {
    return quotes.toSorted(
      (left, right) => byDuration(left, right) || byMoney(left, right)
    );
  }

  if (preference === "CHEAPEST") {
    return quotes.toSorted(
      (left, right) => byMoney(left, right) || byDuration(left, right)
    );
  }

  const topWorth = Math.max(...quotes.map(worth), 0);
  const price = (quote: BridgeQuote) =>
    routePrice(quote, worth, topWorth, payUsd ?? FALLBACK_PAY_USD);

  return quotes.toSorted(
    (left, right) => price(left) - price(right) || byMoney(left, right)
  );
};

/**
 * One offer per carrier. LI.FI reaches some of those that are asked directly as
 * well, for a fee of its own; whichever of the two leaves more stands for both.
 */
export const oneQuotePerCarrier = (
  quotes: BridgeQuote[],
  isExactReceipt = false
): BridgeQuote[] => {
  const worth = quoteWorth(isExactReceipt);
  const best = new Map<string, BridgeQuote>();

  for (const quote of quotes) {
    const known = best.get(quote.id);

    if (!known || worth(quote) > worth(known)) {
      best.set(quote.id, quote);
    }
  }

  return [...best.values()];
};

export interface BridgeQuoteTags {
  /** Of several, the one that leaves the most. */
  cheapest: string | null;
  /** Of several, the first to arrive, if that is worth a word. */
  fastest: string | null;
}

/** Less than this apart is as fast as one another. */
const FASTER_BY_SECONDS = 5;

export const tagBridgeQuotes = (
  quotes: BridgeQuote[],
  isExactReceipt = false
): BridgeQuoteTags => {
  if (quotes.length < 2) {
    return { cheapest: null, fastest: null };
  }

  const [first, second] = quotes.toSorted(byDuration);
  const cheapest = quotes.toSorted(byWorth(quoteWorth(isExactReceipt)))[0];
  const isAhead =
    first.durationSeconds !== null &&
    (second.durationSeconds ?? Number.MAX_SAFE_INTEGER) -
      first.durationSeconds >=
      FASTER_BY_SECONDS;

  return { cheapest: cheapest.id, fastest: isAhead ? first.id : null };
};

export interface GasZipEligibilityParams {
  fromChainId: number;
  fromTokenAddress: string;
  toChainId: number;
  toNativeTokenAddress: string | null;
  toTokenAddress: string;
}

/**
 * Gas.zip only moves native gas tokens between two different chains. The
 * deposit chain needs a pinned Direct Forwarder and the destination chain must
 * be in the Gas.zip outbound list (Lens is in both).
 */
export const isGasZipEligibleRoute = ({
  fromChainId,
  fromTokenAddress,
  toChainId,
  toNativeTokenAddress,
  toTokenAddress
}: GasZipEligibilityParams): boolean =>
  fromChainId !== toChainId &&
  isGasZipDepositChain(fromChainId) &&
  isGasZipOutboundChain(toChainId) &&
  isLifiNativeToken(fromTokenAddress) &&
  toNativeTokenAddress !== null &&
  toTokenAddress.toLowerCase() === toNativeTokenAddress.toLowerCase();

export interface RelayEligibilityParams {
  fromChainId: number;
  /** Same-chain quotes are only useful in swap mode. */
  isSwap: boolean;
  toChainId: number;
}

/**
 * Chains Relay rejects as origin or destination ("chain 232 not supported",
 * UNSUPPORTED_CHAIN — 28 times in two days on relay-bridge). Asking anyway
 * only costs a failed request; the route is left to the other providers.
 */
export const RELAY_UNSUPPORTED_CHAIN_IDS: ReadonlySet<number> = new Set([
  232 // Lens Chain
]);

/**
 * Relay prices both cross-chain bridges and same-chain swaps. A same-chain
 * pair in bridge mode is not a route this page offers.
 */
export const isRelayEligibleRoute = ({
  fromChainId,
  isSwap,
  toChainId
}: RelayEligibilityParams): boolean =>
  fromChainId > 0 &&
  toChainId > 0 &&
  !RELAY_UNSUPPORTED_CHAIN_IDS.has(fromChainId) &&
  !RELAY_UNSUPPORTED_CHAIN_IDS.has(toChainId) &&
  (fromChainId !== toChainId || isSwap);

export interface AcrossEligibilityParams {
  fromChainId: number;
  fromSymbol: string;
  toChainId: number;
  toSymbol: string;
}

/**
 * Across moves one canonical asset between two chains. The symbols must match
 * so ETH does not get quoted as WETH, and the pair must be one Across relays.
 */
export const isAcrossEligibleRoute = ({
  fromChainId,
  fromSymbol,
  toChainId,
  toSymbol
}: AcrossEligibilityParams): boolean => {
  const from = fromSymbol.trim().toUpperCase();
  const to = toSymbol.trim().toUpperCase();

  return (
    fromChainId > 0 &&
    toChainId > 0 &&
    fromChainId !== toChainId &&
    from.length > 0 &&
    from === to &&
    ACROSS_SYMBOLS.has(from)
  );
};
