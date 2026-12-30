/**
 * Client for the `relay-trade` Edge Function, which proxies the Relay quote API
 * on Base.
 *
 * This is the only trade engine, and it replaced the Uniswap Trading API proxy
 * before it. Uniswap could not price every wrapper — a listing whose depth sits
 * in a venue the API would not route came back unpriced — while Relay returns an
 * executable recipe for every tokenized stock it indexes, calldata included. That
 * also removes a round trip: there is no second call to build the swap, because
 * the quote already carries the steps to sign.
 *
 * Only ever reached through a dynamic `import()` from the trade panel, which
 * itself mounts on user interaction, so `viem` never touches the feed graph
 * (docs/perf-js.md).
 *
 * The API holds a shared key and pins the chain, so there is no direct-browser
 * path to it and every call goes through the proxy.
 */
import type { Address, Hex } from "viem";
import {
  getRelayTradeFunctionUrl,
  getSupabaseConfig
} from "@/helpers/supabase/getSupabaseConfig";
import {
  BASE_USDC_ADDRESS,
  EVM_ADDRESS_PATTERN
} from "@/helpers/tokenizedStockTrade/chain";
import { coalesceInFlight } from "@/helpers/tokenizedStockTrade/inFlightDedupe";
import {
  applyStockTradeSlippage,
  type StockSwapQuote,
  type StockTradeCashAsset,
  type StockTradeSide
} from "@/helpers/tokenizedStockTrade/swap";

/** Relay's sentinel for native ETH rather than WETH. */
const NATIVE_ETH_ADDRESS =
  "0x0000000000000000000000000000000000000000" as const;
const RELAY_TRADE_TIMEOUT_MS = 12_000;
const MAX_QUOTE_STEPS = 8;

/**
 * One transaction the recipe asks for, ready to hand to a wallet.
 *
 * `id` is Relay's own label — `approve` and `swap` for the flows this app
 * serves — and is what the progress view keys off, so the stepper reports the
 * steps the quote actually named instead of a list guessed from the side.
 */
export interface RelayStepTransaction {
  data: Hex;
  id: string;
  to: Address;
  value: bigint;
}

/**
 * A quote from the Relay API, restated in the shape the sheet reads.
 */
export interface RelayApiStockSwapQuote extends StockSwapQuote {
  /**
   * A priced preview with no steps. The sheet shows it while an amount is being
   * typed and asks for an executable quote only when the user commits, which is
   * the request flow Relay asks integrators to use.
   */
  isIndicative: boolean;
  /** Relay's id for the request, kept for support and for tracing a fill. */
  requestId: string | null;
  source: "relay-api";
  /** The transactions to sign, in the order Relay returned them. */
  steps: RelayStepTransaction[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const HEX_DATA_PATTERN = /^0x[a-fA-F0-9]+$/;
const RAW_UINT_PATTERN = /^[0-9]{1,78}$/;

/**
 * The API and the proxy both deal in raw base units: the output amount for a
 * share is the integer the balance read would return, not a decimal string.
 * Scaling it by the token's decimals again would report eighteen-figure share
 * counts, so this only ever converts the digits it is given.
 */
const parseRawAmount = (value: unknown): bigint | null => {
  if (typeof value !== "string" || !RAW_UINT_PATTERN.test(value.trim())) {
    return null;
  }

  const parsed = BigInt(value.trim());

  return parsed > 0n ? parsed : null;
};

/**
 * Validates one step before it can reach a wallet. This is the `to`, `data` and
 * `value` the sheet signs, so a malformed answer from the proxy must read as "no
 * quote" rather than as a transaction to broadcast.
 *
 * Every field is required: the proxy always emits all four, so a missing one
 * means the answer did not come from it, and defaulting `value` to zero would
 * quietly turn a malformed native-ETH buy into one that sends no ETH.
 */
const readStepTransaction = (value: unknown): RelayStepTransaction | null => {
  if (!isRecord(value)) {
    return null;
  }

  const { data, id, to, value: rawValue } = value;

  if (
    typeof data !== "string" ||
    data.length <= 2 ||
    !HEX_DATA_PATTERN.test(data) ||
    typeof to !== "string" ||
    !EVM_ADDRESS_PATTERN.test(to) ||
    typeof rawValue !== "string" ||
    !RAW_UINT_PATTERN.test(rawValue.trim())
  ) {
    return null;
  }

  return {
    data: data as Hex,
    id: typeof id === "string" && id.length > 0 ? id : "swap",
    to: to as Address,
    value: BigInt(rawValue.trim())
  };
};

/**
 * One call to the proxy. Returns null for every failure — a missing proxy, an
 * unset key, a throttle or a pair with no route all mean the same thing to a
 * caller: there is no price for this trade.
 */
const requestRelayTrade = async (
  body: Record<string, unknown>
): Promise<Record<string, unknown> | null> => {
  const config = getSupabaseConfig();
  const functionUrl = getRelayTradeFunctionUrl();

  if (!(config && functionUrl)) {
    return null;
  }

  try {
    const response = await fetch(functionUrl, {
      body: JSON.stringify(body),
      headers: {
        Authorization: `Bearer ${config.anonKey}`,
        apikey: config.anonKey,
        "Content-Type": "application/json"
      },
      method: "POST",
      signal: AbortSignal.timeout(RELAY_TRADE_TIMEOUT_MS)
    });

    if (!response.ok) {
      return null;
    }

    const payload: unknown = await response.json().catch(() => null);

    return isRecord(payload) ? payload : null;
  } catch {
    return null;
  }
};

export const isRelayStockSwapQuote = (
  quote: StockSwapQuote | null
): quote is RelayApiStockSwapQuote =>
  quote !== null && "source" in quote && quote.source === "relay-api";

interface QuoteRelayStockSwapParams {
  account: Address;
  amountIn: bigint;
  cashAsset: StockTradeCashAsset;
  /**
   * `true` asks for the preview quote the sheet displays: priced, no calldata.
   * The default is an executable quote, because that is what a trade signs.
   */
  indicative?: boolean;
  side: StockTradeSide;
  token: Address;
}

export const quoteRelayStockSwap = async ({
  account,
  amountIn,
  cashAsset,
  indicative = false,
  side,
  token
}: QuoteRelayStockSwapParams): Promise<RelayApiStockSwapQuote | null> => {
  if (amountIn <= 0n) {
    return null;
  }

  const cashToken =
    cashAsset === "eth" ? NATIVE_ETH_ADDRESS : BASE_USDC_ADDRESS;
  const originCurrency = side === "buy" ? cashToken : token;
  const destinationCurrency = side === "buy" ? token : cashToken;

  const requestBody: Record<string, unknown> = {
    amount: amountIn.toString(),
    destinationCurrency,
    originCurrency,
    user: account
  };

  if (indicative) {
    requestBody.indicative = true;
  }

  /**
   * The panel re-asks on every debounce tick, and the same amount can be asked
   * for twice by the preview and the trade. One upstream call answers all of
   * them: identical requests share the in-flight promise, so nothing leaves the
   * browser twice for the same question.
   */
  const payload = await coalesceInFlight(
    `relay-quote:${JSON.stringify(requestBody)}`,
    () => requestRelayTrade(requestBody)
  );

  const quote = payload?.quote;

  if (!isRecord(quote)) {
    return null;
  }

  const amountOut = parseRawAmount(quote.amountOut);

  if (amountOut === null) {
    return null;
  }

  const isIndicative = quote.indicative === true;
  const rawSteps = Array.isArray(quote.steps) ? quote.steps : [];

  /**
   * A preview is priced without a recipe, so it is accepted with no steps. An
   * executable quote with none, or more than a stock trade has ever needed, is
   * not something this sheet can walk: reading it as "no quote" keeps a partial
   * recipe from taking an approval without ever reaching the swap.
   */
  if (rawSteps.length > MAX_QUOTE_STEPS) {
    return null;
  }

  if (!isIndicative && rawSteps.length === 0) {
    return null;
  }

  const steps: RelayStepTransaction[] = [];

  for (const rawStep of rawSteps) {
    const step = readStepTransaction(rawStep);

    if (!step) {
      return null;
    }

    steps.push(step);
  }

  /**
   * No price impact is measured here. It belongs to the sheet, which is the only
   * layer that holds the share's published price, and is derived there from this
   * quote's two legs — see `resolveStockTradePriceImpactBps`.
   */
  return {
    amountIn,
    amountOut,
    amountOutMinimum: applyStockTradeSlippage(amountOut),
    isIndicative,
    requestId: typeof quote.requestId === "string" ? quote.requestId : null,
    source: "relay-api",
    steps
  };
};
