/**
 * Best-price routing for tokenized stock trades on Base.
 *
 * Relay, LI.FI, KyberSwap, and ParaSwap are asked for the same trade in
 * parallel (covering Uniswap v2/v3/v4, Aerodrome, Slipstream, and Base DEXs)
 * and the one that hands back more of the output asset wins. All answers are
 * restated in one shape — legs plus the transactions to sign — so the sheet
 * signs whichever won without knowing where it came from.
 *
 * Across is not asked: its swap API only routes between chains, and answers a
 * Base-to-Base trade with "No bridge routes found for 8453 -> 8453".
 *
 * Reached only through the trade sheet's dynamic import, like the Relay
 * client, so `viem` never joins the feed graph (docs/perf-js.md).
 */
import { type Address, encodeFunctionData, type Hex } from "viem";
import { fetchLifiQuote } from "@/helpers/lifi/api";
import {
  getSupabaseConfig,
  getUniswapTradeFunctionUrl,
  getZeroXTradeFunctionUrl
} from "@/helpers/supabase/getSupabaseConfig";
import {
  BASE_CHAIN_ID,
  BASE_USDC_ADDRESS,
  EVM_ADDRESS_PATTERN,
  getBasePublicClient,
  STOCK_TRADE_SLIPPAGE_BPS
} from "@/helpers/tokenizedStockTrade/chain";
import {
  quoteRelayStockSwap,
  type RelayStepTransaction
} from "@/helpers/tokenizedStockTrade/relayTradeApi";
import {
  applyStockTradeSlippage,
  type StockSwapQuote,
  type StockTradeCashAsset,
  type StockTradeSide
} from "@/helpers/tokenizedStockTrade/swap";

export type StockTradeQuoteSource =
  | "kyberswap"
  | "lifi"
  | "paraswap"
  | "relay"
  | "uniswap"
  | "zerox";

export interface StockTradeQuoteAlternative {
  amountOut: bigint;
  source: StockTradeQuoteSource;
}

export interface StockTradeQuote extends StockSwapQuote {
  /** The other providers' answers, for the "best of" line. */
  alternatives: StockTradeQuoteAlternative[];
  /** Priced preview with no transactions; the trade asks again to execute. */
  isIndicative: boolean;
  source: StockTradeQuoteSource;
  /** Transactions to sign in order; the last one is the swap. */
  steps: RelayStepTransaction[];
}

export interface StockTradeQuoteParams {
  account: Address;
  amountIn: bigint;
  cashAsset: StockTradeCashAsset;
  indicative?: boolean;
  payDecimals?: number;
  receiveDecimals?: number;
  side: StockTradeSide;
  token: Address;
}

const NATIVE_ETH_ADDRESS = "0x0000000000000000000000000000000000000000";
const NATIVE_ETH_E_ADDRESS = "0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE";
const KYBERSWAP_BASE_API = "https://aggregator-api.kyberswap.com/base/api/v1";
const PARASWAP_API = "https://api.paraswap.io";
const AGGREGATOR_TIMEOUT_MS = 6_000;
const UINT_PATTERN = /^[0-9]{1,78}$/;
const HEX_DATA_PATTERN = /^0x[a-fA-F0-9]+$/;

const ERC20_ALLOWANCE_ABI = [
  {
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" }
    ],
    name: "allowance",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" }
    ],
    name: "approve",
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "nonpayable",
    type: "function"
  }
] as const;

const readUint = (value: string | null | undefined): bigint | null =>
  value && UINT_PATTERN.test(value.trim()) ? BigInt(value.trim()) : null;

/**
 * The winner is the answer with the most output: shares for a buy, cash for a
 * sell. Both providers quote the same input, so output alone decides; their
 * fees are already inside it. A tie keeps Relay, the established route.
 */
export const pickBestStockQuote = <
  T extends { amountOut: bigint; source: StockTradeQuoteSource }
>(
  quotes: readonly (T | null)[]
): { alternatives: StockTradeQuoteAlternative[]; best: T } | null => {
  const ranked = quotes
    .filter((quote): quote is T => quote !== null && quote.amountOut > 0n)
    .sort((left, right) =>
      left.amountOut === right.amountOut
        ? left.source === "relay"
          ? -1
          : 1
        : left.amountOut > right.amountOut
          ? -1
          : 1
    );
  const [best, ...rest] = ranked;

  if (!best) {
    return null;
  }

  return {
    alternatives: rest.map((quote) => ({
      amountOut: quote.amountOut,
      source: quote.source
    })),
    best
  };
};

/**
 * A LI.FI quote for the same trade, restated as legs and steps. An ERC-20
 * input needs an allowance for LI.FI's diamond first, so an executable quote
 * reads it and adds an exact-amount approval when it falls short; a preview
 * skips the read, since it signs nothing.
 */
export const quoteLifiStockSwap = async ({
  account,
  amountIn,
  cashAsset,
  indicative = false,
  side,
  token
}: StockTradeQuoteParams): Promise<
  (StockTradeQuote & { source: "lifi" }) | null
> => {
  if (amountIn <= 0n) {
    return null;
  }

  const cashToken =
    cashAsset === "eth" ? NATIVE_ETH_ADDRESS : BASE_USDC_ADDRESS;
  const fromToken = side === "buy" ? cashToken : token;
  const toToken = side === "buy" ? token : cashToken;
  const quote = await fetchLifiQuote({
    fromAddress: account,
    fromAmount: amountIn.toString(),
    fromChain: BASE_CHAIN_ID,
    fromToken,
    slippage: STOCK_TRADE_SLIPPAGE_BPS / 10_000,
    toChain: BASE_CHAIN_ID,
    toToken
  }).catch(() => null);

  const amountOut = readUint(quote?.toAmount);
  const request = quote?.transactionRequest;

  if (
    !quote ||
    amountOut === null ||
    amountOut <= 0n ||
    !request ||
    request.chainId !== BASE_CHAIN_ID ||
    !EVM_ADDRESS_PATTERN.test(request.to) ||
    !HEX_DATA_PATTERN.test(request.data) ||
    readUint(request.value) === null
  ) {
    return null;
  }

  const swapStep: RelayStepTransaction = {
    data: request.data as Hex,
    id: "swap",
    to: request.to as Address,
    value: readUint(request.value) ?? 0n
  };
  const steps: RelayStepTransaction[] = [];

  if (!indicative) {
    if (fromToken !== NATIVE_ETH_ADDRESS) {
      const spender = quote.approvalAddress;

      if (!(spender && EVM_ADDRESS_PATTERN.test(spender))) {
        return null;
      }

      const allowance = await getBasePublicClient().readContract({
        abi: ERC20_ALLOWANCE_ABI,
        address: fromToken as Address,
        args: [account, spender as Address],
        functionName: "allowance"
      });

      if (allowance < amountIn) {
        steps.push({
          data: encodeFunctionData({
            abi: ERC20_ALLOWANCE_ABI,
            args: [spender as Address, amountIn],
            functionName: "approve"
          }),
          id: "approve",
          to: fromToken as Address,
          value: 0n
        });
      }
    }

    steps.push(swapStep);
  }

  return {
    alternatives: [],
    amountIn,
    amountOut,
    amountOutMinimum:
      readUint(quote.toAmountMin) ?? applyStockTradeSlippage(amountOut),
    isIndicative: indicative,
    source: "lifi",
    steps
  };
};

const fetchJsonWithTimeout = async <T>(
  url: string,
  init?: RequestInit
): Promise<T | null> => {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(
    () => controller.abort(),
    AGGREGATOR_TIMEOUT_MS
  );

  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as T;
  } catch {
    return null;
  } finally {
    globalThis.clearTimeout(timer);
  }
};

const prependApproveStepIfNeeded = async ({
  account,
  amountIn,
  fromToken,
  isNative,
  spender
}: {
  account: Address;
  amountIn: bigint;
  fromToken: string;
  isNative: boolean;
  spender: string | undefined;
}): Promise<RelayStepTransaction[] | null> => {
  if (isNative) {
    return [];
  }

  if (!(spender && EVM_ADDRESS_PATTERN.test(spender))) {
    return null;
  }

  const allowance = await getBasePublicClient().readContract({
    abi: ERC20_ALLOWANCE_ABI,
    address: fromToken as Address,
    args: [account, spender as Address],
    functionName: "allowance"
  });

  if (allowance >= amountIn) {
    return [];
  }

  return [
    {
      data: encodeFunctionData({
        abi: ERC20_ALLOWANCE_ABI,
        args: [spender as Address, amountIn],
        functionName: "approve"
      }),
      id: "approve",
      to: fromToken as Address,
      value: 0n
    }
  ];
};

interface KyberRouteResponse {
  code?: number;
  data?: {
    routerAddress?: string;
    routeSummary?: {
      amountOut?: string;
    };
  };
}

interface KyberBuildResponse {
  code?: number;
  data?: {
    amountOut?: string;
    data?: string;
    routerAddress?: string;
    transactionValue?: string;
  };
}

/**
 * KyberSwap Aggregator on Base (Uniswap v2/v3/v4, Aerodrome, Slipstream, etc.).
 */
export const quoteKyberStockSwap = async ({
  account,
  amountIn,
  cashAsset,
  indicative = false,
  side,
  token
}: StockTradeQuoteParams): Promise<
  (StockTradeQuote & { source: "kyberswap" }) | null
> => {
  if (amountIn <= 0n) {
    return null;
  }

  const cashToken =
    cashAsset === "eth" ? NATIVE_ETH_E_ADDRESS : BASE_USDC_ADDRESS;
  const fromToken = side === "buy" ? cashToken : token;
  const toToken = side === "buy" ? token : cashToken;
  const isNativeIn = fromToken === NATIVE_ETH_E_ADDRESS;

  const routeUrl = `${KYBERSWAP_BASE_API}/routes?tokenIn=${encodeURIComponent(fromToken)}&tokenOut=${encodeURIComponent(toToken)}&amountIn=${amountIn.toString()}`;
  const routeRes = await fetchJsonWithTimeout<KyberRouteResponse>(routeUrl, {
    headers: { Accept: "application/json", "x-client-id": "hey-xyz" }
  });

  const routeSummary = routeRes?.data?.routeSummary;
  const initialOut = readUint(routeSummary?.amountOut);
  if (
    routeRes?.code !== 0 ||
    !routeSummary ||
    initialOut === null ||
    initialOut <= 0n
  ) {
    return null;
  }

  if (indicative) {
    return {
      alternatives: [],
      amountIn,
      amountOut: initialOut,
      amountOutMinimum: applyStockTradeSlippage(initialOut),
      isIndicative: true,
      source: "kyberswap",
      steps: []
    };
  }

  const buildRes = await fetchJsonWithTimeout<KyberBuildResponse>(
    `${KYBERSWAP_BASE_API}/route/build`,
    {
      body: JSON.stringify({
        ignoreCappedSlippage: true,
        recipient: account,
        routeSummary,
        sender: account,
        slippageTolerance: STOCK_TRADE_SLIPPAGE_BPS
      }),
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "x-client-id": "hey-xyz"
      },
      method: "POST"
    }
  );

  const built = buildRes?.data;
  const amountOut = readUint(built?.amountOut) ?? initialOut;
  const router = built?.routerAddress ?? routeRes.data?.routerAddress;
  const txValue = readUint(built?.transactionValue ?? "0");

  if (
    buildRes?.code !== 0 ||
    !built ||
    amountOut <= 0n ||
    !router ||
    !EVM_ADDRESS_PATTERN.test(router) ||
    !built.data ||
    !HEX_DATA_PATTERN.test(built.data) ||
    txValue === null
  ) {
    return null;
  }

  const approveSteps = await prependApproveStepIfNeeded({
    account,
    amountIn,
    fromToken,
    isNative: isNativeIn,
    spender: router
  });
  if (approveSteps === null) {
    return null;
  }

  return {
    alternatives: [],
    amountIn,
    amountOut,
    amountOutMinimum: applyStockTradeSlippage(amountOut),
    isIndicative: false,
    source: "kyberswap",
    steps: [
      ...approveSteps,
      {
        data: built.data as Hex,
        id: "swap",
        to: router as Address,
        value: txValue
      }
    ]
  };
};

interface ParaSwapPriceResponse {
  priceRoute?: {
    destAmount?: string;
    destDecimals?: number;
    srcDecimals?: number;
    tokenTransferProxy?: string;
  };
}

interface ParaSwapTxResponse {
  chainId?: number;
  data?: string;
  to?: string;
  value?: string;
}

/**
 * ParaSwap (Velora) Aggregator on Base.
 */
export const quoteParaSwapStockSwap = async ({
  account,
  amountIn,
  cashAsset,
  indicative = false,
  payDecimals,
  receiveDecimals,
  side,
  token
}: StockTradeQuoteParams): Promise<
  (StockTradeQuote & { source: "paraswap" }) | null
> => {
  if (amountIn <= 0n) {
    return null;
  }

  const cashToken =
    cashAsset === "eth" ? NATIVE_ETH_E_ADDRESS : BASE_USDC_ADDRESS;
  const fromToken = side === "buy" ? cashToken : token;
  const toToken = side === "buy" ? token : cashToken;
  const isNativeIn = fromToken === NATIVE_ETH_E_ADDRESS;
  const srcDec =
    payDecimals ?? (side === "buy" ? (cashAsset === "eth" ? 18 : 6) : 18);
  const destDec =
    receiveDecimals ?? (side === "buy" ? 18 : cashAsset === "eth" ? 18 : 6);

  const priceUrl = `${PARASWAP_API}/prices?srcToken=${encodeURIComponent(fromToken)}&destToken=${encodeURIComponent(toToken)}&amount=${amountIn.toString()}&srcDecimals=${srcDec}&destDecimals=${destDec}&side=SELL&network=${BASE_CHAIN_ID}&version=6.2`;
  const priceRes = await fetchJsonWithTimeout<ParaSwapPriceResponse>(priceUrl, {
    headers: { Accept: "application/json" }
  });

  const priceRoute = priceRes?.priceRoute;
  const amountOut = readUint(priceRoute?.destAmount);
  if (!priceRoute || amountOut === null || amountOut <= 0n) {
    return null;
  }

  if (indicative) {
    return {
      alternatives: [],
      amountIn,
      amountOut,
      amountOutMinimum: applyStockTradeSlippage(amountOut),
      isIndicative: true,
      source: "paraswap",
      steps: []
    };
  }

  const txRes = await fetchJsonWithTimeout<ParaSwapTxResponse>(
    `${PARASWAP_API}/transactions/${BASE_CHAIN_ID}?ignoreChecks=true`,
    {
      body: JSON.stringify({
        destDecimals: priceRoute.destDecimals ?? destDec,
        destToken: toToken,
        priceRoute,
        receiver: account,
        slippage: STOCK_TRADE_SLIPPAGE_BPS,
        srcAmount: amountIn.toString(),
        srcDecimals: priceRoute.srcDecimals ?? srcDec,
        srcToken: fromToken,
        userAddress: account
      }),
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json"
      },
      method: "POST"
    }
  );

  const txValue = readUint(txRes?.value ?? "0");
  if (
    !txRes ||
    txRes.chainId !== BASE_CHAIN_ID ||
    !txRes.to ||
    !EVM_ADDRESS_PATTERN.test(txRes.to) ||
    !txRes.data ||
    !HEX_DATA_PATTERN.test(txRes.data) ||
    txValue === null
  ) {
    return null;
  }

  const approveSteps = await prependApproveStepIfNeeded({
    account,
    amountIn,
    fromToken,
    isNative: isNativeIn,
    spender: priceRoute.tokenTransferProxy
  });
  if (approveSteps === null) {
    return null;
  }

  return {
    alternatives: [],
    amountIn,
    amountOut,
    amountOutMinimum: applyStockTradeSlippage(amountOut),
    isIndicative: false,
    source: "paraswap",
    steps: [
      ...approveSteps,
      {
        data: txRes.data as Hex,
        id: "swap",
        to: txRes.to as Address,
        value: txValue
      }
    ]
  };
};

interface UniswapProxyStep {
  data?: string;
  id?: string;
  to?: string;
  value?: string;
}

interface UniswapProxyResponse {
  quote?: {
    amountOut?: string;
    indicative?: boolean;
    minimumAmountOut?: string | null;
    steps?: UniswapProxyStep[];
  } | null;
}

/**
 * Uniswap Trading API (v2/v3/v4) on Base via the `uniswap-trade` Supabase Edge
 * Function. Zero integrator fee; every returned step runs through
 * `sendBaseStockTransaction` so the Base Builder Code is always appended.
 */
export const quoteUniswapStockSwap = async ({
  account,
  amountIn,
  cashAsset,
  indicative = false,
  side,
  token
}: StockTradeQuoteParams): Promise<
  (StockTradeQuote & { source: "uniswap" }) | null
> => {
  if (amountIn <= 0n) {
    return null;
  }

  const functionUrl = getUniswapTradeFunctionUrl();
  const config = getSupabaseConfig();

  if (!(functionUrl && config)) {
    return null;
  }

  const cashToken =
    cashAsset === "eth" ? NATIVE_ETH_ADDRESS : BASE_USDC_ADDRESS;
  const originCurrency = side === "buy" ? cashToken : token;
  const destinationCurrency = side === "buy" ? token : cashToken;

  const res = await fetchJsonWithTimeout<UniswapProxyResponse>(functionUrl, {
    body: JSON.stringify({
      amount: amountIn.toString(),
      destinationCurrency,
      indicative,
      originCurrency,
      user: account
    }),
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${config.anonKey}`,
      apikey: config.anonKey,
      "Content-Type": "application/json"
    },
    method: "POST"
  });

  const quote = res?.quote;
  const amountOut = readUint(quote?.amountOut);

  if (!quote || amountOut === null || amountOut <= 0n) {
    return null;
  }

  const amountOutMinimum =
    readUint(quote.minimumAmountOut) ?? applyStockTradeSlippage(amountOut);

  if (indicative) {
    return {
      alternatives: [],
      amountIn,
      amountOut,
      amountOutMinimum,
      isIndicative: true,
      source: "uniswap",
      steps: []
    };
  }

  const rawSteps = Array.isArray(quote.steps) ? quote.steps : [];

  if (rawSteps.length === 0) {
    return null;
  }

  const steps: RelayStepTransaction[] = [];

  for (const [index, raw] of rawSteps.entries()) {
    const stepValue = readUint(raw.value ?? "0");
    if (
      !(
        raw.to &&
        EVM_ADDRESS_PATTERN.test(raw.to) &&
        raw.data &&
        HEX_DATA_PATTERN.test(raw.data) &&
        stepValue !== null
      )
    ) {
      return null;
    }

    steps.push({
      data: raw.data as Hex,
      id: typeof raw.id === "string" && raw.id ? raw.id : `step-${index}`,
      to: raw.to as Address,
      value: stepValue
    });
  }

  return {
    alternatives: [],
    amountIn,
    amountOut,
    amountOutMinimum,
    isIndicative: false,
    source: "uniswap",
    steps
  };
};

interface ZeroXProxyResponse {
  quote?: {
    allowanceTarget?: string | null;
    amountOut?: string;
    indicative?: boolean;
    minimumAmountOut?: string | null;
    steps?: UniswapProxyStep[];
  } | null;
}

/**
 * 0x Swap API v2 (AllowanceHolder) on Base via the `zerox-trade` Supabase Edge
 * Function. Zero integrator fee; every returned step runs through
 * `sendBaseStockTransaction` so the Base Builder Code is always appended.
 */
export const quoteZeroXStockSwap = async ({
  account,
  amountIn,
  cashAsset,
  indicative = false,
  side,
  token
}: StockTradeQuoteParams): Promise<
  (StockTradeQuote & { source: "zerox" }) | null
> => {
  if (amountIn <= 0n) {
    return null;
  }

  const functionUrl = getZeroXTradeFunctionUrl();
  const config = getSupabaseConfig();

  if (!(functionUrl && config)) {
    return null;
  }

  const cashToken =
    cashAsset === "eth" ? NATIVE_ETH_ADDRESS : BASE_USDC_ADDRESS;
  const originCurrency = side === "buy" ? cashToken : token;
  const destinationCurrency = side === "buy" ? token : cashToken;
  const isNativeIn = originCurrency === NATIVE_ETH_ADDRESS;

  const res = await fetchJsonWithTimeout<ZeroXProxyResponse>(functionUrl, {
    body: JSON.stringify({
      amount: amountIn.toString(),
      destinationCurrency,
      indicative,
      originCurrency,
      user: account
    }),
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${config.anonKey}`,
      apikey: config.anonKey,
      "Content-Type": "application/json"
    },
    method: "POST"
  });

  const quote = res?.quote;
  const amountOut = readUint(quote?.amountOut);

  if (!quote || amountOut === null || amountOut <= 0n) {
    return null;
  }

  const amountOutMinimum =
    readUint(quote.minimumAmountOut) ?? applyStockTradeSlippage(amountOut);

  if (indicative) {
    return {
      alternatives: [],
      amountIn,
      amountOut,
      amountOutMinimum,
      isIndicative: true,
      source: "zerox",
      steps: []
    };
  }

  const rawSteps = Array.isArray(quote.steps) ? quote.steps : [];
  const rawSwap = rawSteps[0];
  const swapValue = readUint(rawSwap?.value ?? "0");

  if (
    !(
      rawSwap?.to &&
      EVM_ADDRESS_PATTERN.test(rawSwap.to) &&
      rawSwap.data &&
      HEX_DATA_PATTERN.test(rawSwap.data) &&
      swapValue !== null
    )
  ) {
    return null;
  }

  const approveSteps = await prependApproveStepIfNeeded({
    account,
    amountIn,
    fromToken: originCurrency,
    isNative: isNativeIn,
    spender: quote.allowanceTarget ?? rawSwap.to
  });

  if (approveSteps === null) {
    return null;
  }

  return {
    alternatives: [],
    amountIn,
    amountOut,
    amountOutMinimum,
    isIndicative: false,
    source: "zerox",
    steps: [
      ...approveSteps,
      {
        data: rawSwap.data as Hex,
        id: "swap",
        to: rawSwap.to as Address,
        value: swapValue
      }
    ]
  };
};

/**
 * Asks Relay, LI.FI, KyberSwap, ParaSwap, Uniswap, and 0x for the same trade in
 * parallel and returns the best output, keeping the others as alternatives. Any
 * provider failing simply leaves the rest; all failing is "no quote".
 */
export const quoteBestStockSwap = async (
  params: StockTradeQuoteParams
): Promise<StockTradeQuote | null> => {
  const [relay, lifi, kyberswap, paraswap, uniswap, zerox] = await Promise.all([
    quoteRelayStockSwap(params)
      .then(
        (quote): StockTradeQuote | null =>
          quote && {
            alternatives: [],
            amountIn: quote.amountIn,
            amountOut: quote.amountOut,
            amountOutMinimum: quote.amountOutMinimum,
            isIndicative: quote.isIndicative,
            source: "relay",
            steps: quote.steps
          }
      )
      .catch(() => null),
    quoteLifiStockSwap(params).catch(() => null),
    quoteKyberStockSwap(params).catch(() => null),
    quoteParaSwapStockSwap(params).catch(() => null),
    quoteUniswapStockSwap(params).catch(() => null),
    quoteZeroXStockSwap(params).catch(() => null)
  ]);
  const picked = pickBestStockQuote([
    relay,
    lifi,
    kyberswap,
    paraswap,
    uniswap,
    zerox
  ]);

  return picked ? { ...picked.best, alternatives: picked.alternatives } : null;
};
