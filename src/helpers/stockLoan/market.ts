/**
 * Aave V4's "Coinbase Stocks" market on Base: what a tokenized stock can be
 * borrowed against, and on which terms.
 *
 * Terms come from Aave's public API because governance changes them (AAPLc went
 * from 78% to 65% in a month), so nothing here is a constant except where the
 * market lives. What the wallet itself has there is read from the chain instead
 * (`positionRead.ts`): repaying must keep working while the API is down.
 *
 * Plain `fetch` and no `viem`, so the stock page can ask for a limit without
 * the wallet stack.
 */

export const AAVE_STOCKS_SPOKE_ADDRESS =
  "0x17905Db0e4A3514467539956c084180616AE7B8D" as const;
const BASE_CHAIN_ID = 8453;
const AAVE_API_URL = "https://api.v4.aave.com/graphql";
const AAVE_API_TIMEOUT_MS = 10_000;

/**
 * Token of each reserve, by reserve id. The pair never changes on-chain, and
 * reserves listed after this list are picked up by `positionRead.ts`.
 */
export const AAVE_STOCKS_RESERVE_TOKENS: readonly string[] = [
  "0xb200000000000000000000c2e324d24d7eecd1fb", // AAPLc
  "0xb200000000000000000000d9192b6b456483c2e8", // AMZNc
  "0xb2000000000000000000002d0ba3164cc74f58b7", // GOOGLc
  "0xb2000000000000000000008bc8786b856e61707c", // METAc
  "0xb200000000000000000000ab99cfa739e253872b", // MSFTc
  "0xb20000000000000000000078ee7ce2fe4908108c", // NVDAc
  "0xb2000000000000000000001e800a7f5189430cd0", // TSLAc
  "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913", // USDC
  "0xb2000000000000000000007b9fcbd005511acbd5", // SPCXc
  "0xb20000000000000000000058b8c947e44011dfe6", // NFLXc
  "0xb200000000000000000000347afba223d7b6b63c", // ORCLc
  "0xb2000000000000000000007d16372840df4dabbe", // PLTRc
  "0xb2000000000000000000000d8ce462e99ee7a47b", // AMDc
  "0xb20000000000000000000082cd2c7801305808df", // NOWc
  "0xb2000000000000000000004884b426556b92883d", // MSTRc
  "0xb20000000000000000000016e38fd364d271ba28" // ANTc
];
export const AAVE_STOCKS_USDC_RESERVE_ID = 7;

/** Reserves are read at most this often; a limit older than this is refetched. */
export const STOCK_LOAN_MARKET_STALE_MS = 60_000;

/**
 * Coinbase offers these tokens under Regulation S, so nobody in the United
 * States or its territories gets a loan offer. Aave's own region answer is
 * asked as well; either one is enough to withhold it.
 */
const RESTRICTED_COUNTRIES = new Set([
  "AS",
  "GU",
  "MP",
  "PR",
  "UM",
  "US",
  "VI"
]);

export interface StockLoanStock {
  /** Shares that still fit under the reserve's cap. */
  capLeft: number;
  /** Share of the value that can be borrowed before liquidation, 0–1. */
  collateralFactor: number;
  /** Extra borrow cost riskier collateral adds, 0–1. */
  collateralRisk: number;
  /** Lowercase token address. */
  contractAddress: string;
  isPaused: boolean;
  /** Aave takes new collateral for it right now. */
  isSuppliable: boolean;
  /** Most a liquidator keeps on top of the debt it repays, 0–1. */
  maxPenalty: number;
  /** The price Aave itself values the token at. */
  priceUsd: number;
  reserveId: number;
  symbol: string;
}

export interface StockLoanMarket {
  /** USDC that can be borrowed right now: pool cash, or the cap if lower. */
  availableUsdc: number;
  /** Yearly, in percent: 3.79. */
  borrowApy: number;
  isBorrowable: boolean;
  isLendable: boolean;
  /** False where these tokens may not be offered. */
  isRegionAllowed: boolean;
  /** USDC lenders can still add. */
  lendRoomUsdc: number;
  /** Keyed by lowercase token address. */
  stocks: Record<string, StockLoanStock>;
  /** Yearly, in percent. */
  supplyApy: number;
}

const MARKET_QUERY = `query StockLoanMarket($spoke: SpokeInput!) {
  reserves(request: { query: { spoke: $spoke } }) {
    onChainId
    canBorrow
    canSupply
    canUseAsCollateral
    asset {
      underlying { address info { symbol } }
      summary { availableLiquidity { amount { value } } }
    }
    settings {
      collateralFactor { normalized }
      collateralRisk { normalized }
      maxLiquidationBonus { normalized }
      borrowCap { amount { value } }
      supplyCap { amount { value } }
    }
    status { active frozen paused }
    summary {
      borrowApy { normalized }
      borrowed { amount { value } }
      supplied { amount { value } exchangeRate { value } }
      supplyApy { normalized }
    }
  }
}`;

const REGION_QUERY = `query StockLoanRegion($request: AssetsRequest!) {
  areAssetsGeoblocked(request: $request) { isGeoblocked }
}`;

type Json = Record<string, unknown>;

const record = (value: unknown): Json =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Json)
    : {};

/** Walks `path` and reads a finite number, or null for anything else. */
const numberAt = (source: unknown, ...path: string[]): number | null => {
  let node: unknown = source;

  for (const key of path) {
    node = record(node)[key];
  }

  if (typeof node !== "string" && typeof node !== "number") {
    return null;
  }

  const parsed = Number(node);

  return node !== "" && Number.isFinite(parsed) ? parsed : null;
};

const requestAave = async (
  query: string,
  variables: Json,
  signal?: AbortSignal
): Promise<Json> => {
  const timeout = AbortSignal.timeout(AAVE_API_TIMEOUT_MS);
  const response = await fetch(AAVE_API_URL, {
    body: JSON.stringify({ query, variables }),
    headers: { "Content-Type": "application/json" },
    method: "POST",
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout
  });

  if (!response.ok) {
    throw new Error(`Aave answered ${response.status}`);
  }

  const payload = record(await response.json());

  if (Array.isArray(payload.errors) && payload.errors.length > 0) {
    throw new Error("Aave refused the query");
  }

  return record(payload.data);
};

/**
 * Turns the API's reserves into the market, dropping any reserve with a figure
 * missing. A stock without a price or a collateral factor cannot be offered:
 * guessing either would guess when somebody's shares get sold.
 */
export const parseStockLoanReserves = (
  reserves: unknown
): Omit<StockLoanMarket, "isRegionAllowed"> | null => {
  const stocks: Record<string, StockLoanStock> = {};
  let cash: Omit<StockLoanMarket, "isRegionAllowed" | "stocks"> | null = null;

  for (const entry of Array.isArray(reserves) ? reserves : []) {
    const reserve = record(entry);
    const underlying = record(record(reserve.asset).underlying);
    const address = String(underlying.address ?? "").toLowerCase();
    const reserveId = numberAt(reserve, "onChainId");
    const status = record(reserve.status);
    const isPaused = status.paused === true || status.active === false;
    const supplied = numberAt(
      reserve,
      "summary",
      "supplied",
      "amount",
      "value"
    );
    const supplyCap = numberAt(
      reserve,
      "settings",
      "supplyCap",
      "amount",
      "value"
    );

    if (reserveId === null || supplied === null || supplyCap === null) {
      continue;
    }

    const capLeft = Math.max(0, supplyCap - supplied);

    if (reserveId === AAVE_STOCKS_USDC_RESERVE_ID) {
      const cashInPool = numberAt(
        reserve,
        "asset",
        "summary",
        "availableLiquidity",
        "amount",
        "value"
      );
      const borrowed = numberAt(
        reserve,
        "summary",
        "borrowed",
        "amount",
        "value"
      );
      const borrowCap = numberAt(
        reserve,
        "settings",
        "borrowCap",
        "amount",
        "value"
      );
      const borrowApy = numberAt(reserve, "summary", "borrowApy", "normalized");
      const supplyApy = numberAt(reserve, "summary", "supplyApy", "normalized");

      if (
        cashInPool === null ||
        borrowed === null ||
        borrowCap === null ||
        borrowApy === null ||
        supplyApy === null
      ) {
        continue;
      }

      cash = {
        availableUsdc: Math.max(0, Math.min(cashInPool, borrowCap - borrowed)),
        borrowApy,
        isBorrowable: reserve.canBorrow === true && !isPaused,
        isLendable: reserve.canSupply === true && !isPaused,
        lendRoomUsdc: capLeft,
        supplyApy
      };
      continue;
    }

    const priceUsd = numberAt(
      reserve,
      "summary",
      "supplied",
      "exchangeRate",
      "value"
    );
    const factor = numberAt(
      reserve,
      "settings",
      "collateralFactor",
      "normalized"
    );
    const penalty = numberAt(
      reserve,
      "settings",
      "maxLiquidationBonus",
      "normalized"
    );
    const risk = numberAt(reserve, "settings", "collateralRisk", "normalized");

    if (
      !/^0x[0-9a-f]{40}$/.test(address) ||
      priceUsd === null ||
      !(priceUsd > 0) ||
      factor === null ||
      !(factor > 0 && factor < 100) ||
      penalty === null ||
      risk === null
    ) {
      continue;
    }

    stocks[address] = {
      capLeft,
      collateralFactor: factor / 100,
      collateralRisk: risk / 100,
      contractAddress: address,
      isPaused,
      isSuppliable:
        reserve.canSupply === true &&
        reserve.canUseAsCollateral === true &&
        !isPaused &&
        status.frozen !== true,
      maxPenalty: penalty / 100,
      priceUsd,
      reserveId,
      symbol: String(record(underlying.info).symbol ?? "")
    };
  }

  return cash ? { ...cash, stocks } : null;
};

/** The visitor's country from Cloudflare's own page, or null without it. */
export const parseTraceCountry = (trace: string): string | null =>
  trace.match(/^loc=([A-Z]{2})$/m)?.[1] ?? null;

let countryPromise: Promise<string | null> | null = null;

const readCountry = (): Promise<string | null> => {
  countryPromise ??= fetch("/cdn-cgi/trace", {
    signal: AbortSignal.timeout(5000)
  })
    .then(async (response) =>
      response.ok ? parseTraceCountry(await response.text()) : null
    )
    .catch(() => null);

  return countryPromise;
};

/**
 * Whether the reader may be offered a loan. Aave judges the region by the
 * caller's address, so this has to run in the browser. No answer from Aave is
 * a no: a loan already open can still be managed without this.
 */
const readRegionAllowed = async (
  addresses: string[],
  signal?: AbortSignal
): Promise<boolean> => {
  const [country, data] = await Promise.all([
    readCountry(),
    requestAave(
      REGION_QUERY,
      {
        request: {
          queries: addresses.map((address) => ({
            token: { address, chainId: BASE_CHAIN_ID }
          }))
        }
      },
      signal
    ).catch(() => null)
  ]);
  const answers = data?.areAssetsGeoblocked;

  return (
    !(country && RESTRICTED_COUNTRIES.has(country)) &&
    Array.isArray(answers) &&
    answers.length > 0 &&
    answers.every((answer) => record(answer).isGeoblocked === false)
  );
};

export const fetchStockLoanMarket = async (
  signal?: AbortSignal
): Promise<StockLoanMarket> => {
  const data = await requestAave(
    MARKET_QUERY,
    {
      spoke: { address: AAVE_STOCKS_SPOKE_ADDRESS, chainId: BASE_CHAIN_ID }
    },
    signal
  );
  const market = parseStockLoanReserves(data.reserves);

  if (!market) {
    throw new Error("Aave returned no USDC reserve");
  }

  return {
    ...market,
    isRegionAllowed: await readRegionAllowed(Object.keys(market.stocks), signal)
  };
};
