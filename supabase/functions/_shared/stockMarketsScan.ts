/**
 * Pure pieces of the `stock-markets-scan` function: no network, no Supabase,
 * so they run under vitest as well as Deno.
 */

export interface StockMarketRow {
  contract_address: string;
  liquidity_checked_at: string | null;
  route_checked_at: string | null;
  /** Despite the name: whether any of Hey's trade providers can route a buy. */
  relay_routable: boolean | null;
}

export interface StockMarketSnapshot {
  liquidityUsd: number;
  priceUsd: number | null;
  volume24hUsd: number;
}

/** DexScreener allows 30 addresses per `tokens/v1` request. */
export const DEXSCREENER_BATCH = 30;
/** Six batched reads a minute is far under DexScreener's 300 a minute. */
export const DEXSCREENER_BATCHES_PER_RUN = 6;
/**
 * Every answer is checked again once a day: prices, volume and pools move, so a
 * stock can join or leave the list, without spending the sources' budgets.
 */
const DAY_SECONDS = 24 * 3600;
export const LIQUIDITY_TTL_SECONDS = DAY_SECONDS;

/**
 * Relay gives the App 50 quotes a minute, shared with every user's trade and
 * bridge quote. Six stocks a minute keeps the scan to an eighth of that, and
 * a full pass over the catalog still takes well under a day.
 */
export const RELAY_PROBES_PER_RUN = 6;
/** Stocks probed at once; each probe asks the providers in turn. */
export const ROUTE_PROBE_CONCURRENCY = 2;
/** A route and a refusal are both asked again after a day. */
export const ROUTE_OK_TTL_SECONDS = DAY_SECONDS;
export const ROUTE_REFUSED_TTL_SECONDS = DAY_SECONDS;
/** Up to this share of a window is cut, per contract, so expiries spread out. */
export const ROUTE_TTL_SPREAD = 0.15;
/** $1 in USDC base units: the smallest buy a user is offered still counts. */
export const RELAY_PROBE_AMOUNT = "1000000";

const ADDRESS_PATTERN = /^0x[0-9a-f]{40}$/;

export const normalizeContract = (value: unknown): string | null => {
  const address = typeof value === "string" ? value.trim().toLowerCase() : "";
  return ADDRESS_PATTERN.test(address) ? address : null;
};

const toNumber = (value: unknown): number | null => {
  const number =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : Number.NaN;
  return Number.isFinite(number) ? number : null;
};

/**
 * Pool depth, deepest pool's price and summed 24h volume per contract from a
 * DexScreener `tokens/v1` pair array. Every asked contract gets an entry: one
 * the indexer did not return has no pool, which is an answer (zero), not a gap.
 */
export const parseDexScreenerPairs = (
  payload: unknown,
  asked: string[]
): Map<string, StockMarketSnapshot> => {
  const result = new Map<string, StockMarketSnapshot>();
  const bestPool = new Map<string, number>();
  for (const contract of asked) {
    result.set(contract, { liquidityUsd: 0, priceUsd: null, volume24hUsd: 0 });
  }
  if (!Array.isArray(payload)) {
    return result;
  }

  const seenPairs = new Set<string>();
  for (const pair of payload) {
    if (!pair || typeof pair !== "object") {
      continue;
    }
    const record = pair as Record<string, any>;
    const pairAddress = String(record.pairAddress ?? "").toLowerCase();
    if (pairAddress) {
      if (seenPairs.has(pairAddress)) {
        continue;
      }
      seenPairs.add(pairAddress);
    }
    const poolUsd = Math.max(0, toNumber(record.liquidity?.usd) ?? 0);
    const volume = Math.max(0, toNumber(record.volume?.h24) ?? 0);
    const price = toNumber(record.priceUsd);
    const base = normalizeContract(record.baseToken?.address);
    const quote = normalizeContract(record.quoteToken?.address);

    for (const side of [base, quote]) {
      const entry = side ? result.get(side) : undefined;
      if (!side || !entry) {
        continue;
      }
      entry.liquidityUsd = round2(entry.liquidityUsd + poolUsd);
      entry.volume24hUsd = round2(entry.volume24hUsd + volume);
      if (
        side === base &&
        price !== null &&
        price > 0 &&
        poolUsd >= (bestPool.get(side) ?? -1)
      ) {
        entry.priceUsd = price;
        bestPool.set(side, poolUsd);
      }
    }
  }

  return result;
};

const round2 = (value: number): number => Math.round(value * 100) / 100;

/**
 * Every provider the stock trade panel quotes (`quoteBestStockSwap`), in the
 * order the scan asks them. Relay first, as before; the rest only when Relay
 * has no route, so a stock Relay already routes costs one request.
 */
export const STOCK_ROUTE_PROVIDERS = [
  "relay",
  "zerox",
  "uniswap",
  "kyberswap",
  "paraswap",
  "lifi"
] as const;
export type StockRouteProvider = (typeof STOCK_ROUTE_PROVIDERS)[number];

/** What one provider said about a $1 buy. */
export type StockRouteAnswer =
  /** A quote that buys about a dollar's worth of the stock. */
  | "route"
  /** No route, or a quote far from the share price (a dust pool). */
  | "refused"
  /** Throttled, down, timed out or not configured: says nothing. */
  | "unknown";

/**
 * A quote only counts when what it buys is worth about what it costs. Some
 * aggregators route a $1 buy through a near-empty pool and answer with a tiny
 * or an absurd amount; that is not a stock a reader can buy.
 */
export const FAIR_QUOTE_MIN_RATIO = 0.5;
export const FAIR_QUOTE_MAX_RATIO = 1.5;

/** The probe spends $1 of USDC (`RELAY_PROBE_AMOUNT`). */
const PROBE_SPEND_USD = 1;

/**
 * Value of a quote's output in dollars over the dollar spent, or null when the
 * amount or the reference price is unusable.
 */
export const quoteValueRatio = (
  amountOut: bigint,
  decimals: number,
  priceUsd: number | null
): number | null => {
  if (
    amountOut <= 0n ||
    !Number.isInteger(decimals) ||
    decimals < 0 ||
    decimals > 36 ||
    priceUsd === null ||
    !Number.isFinite(priceUsd) ||
    priceUsd <= 0
  ) {
    return null;
  }
  const shares = Number(amountOut) / 10 ** decimals;
  return (shares * priceUsd) / PROBE_SPEND_USD;
};

/**
 * A provider's quote, judged against the share price. Without a reference
 * price or decimals any positive amount is a route, as Relay's answer was.
 */
export const judgeStockQuote = (
  amountOut: bigint | null,
  decimals: number | null,
  priceUsd: number | null
): StockRouteAnswer => {
  if (amountOut === null || amountOut <= 0n) {
    return "refused";
  }
  if (decimals === null || priceUsd === null) {
    return "route";
  }
  const ratio = quoteValueRatio(amountOut, decimals, priceUsd);
  if (ratio === null) {
    return "route";
  }
  return ratio >= FAIR_QUOTE_MIN_RATIO && ratio <= FAIR_QUOTE_MAX_RATIO
    ? "route"
    : "refused";
};

/** A missing or refused key (401, 403) and a throttle (429) are about us. */
const SAYS_NOTHING_OF_ROUTES: ReadonlySet<number> = new Set([401, 403, 429]);

/** How an HTTP status reads when the body held no usable quote. */
export const routeAnswerFromStatus = (status: number): StockRouteAnswer =>
  status >= 400 && status < 500 && !SAYS_NOTHING_OF_ROUTES.has(status)
    ? "refused"
    : "unknown";

/**
 * One stock's verdict from its providers' answers: routable as soon as one has
 * a fair route (naming the first, in provider order); not routable only when
 * most of the providers asked actually said no. Otherwise nothing is stored
 * and the stock is asked again later, so a provider's bad minute can neither
 * add nor drop a stock.
 */
export const combineRouteAnswers = (
  answers: ReadonlyArray<{
    answer: StockRouteAnswer;
    provider: StockRouteProvider;
  }>
): { provider: StockRouteProvider | null; routable: boolean | null } => {
  const routed = STOCK_ROUTE_PROVIDERS.find((provider) =>
    answers.some(
      (entry) => entry.provider === provider && entry.answer === "route"
    )
  );
  if (routed) {
    return { provider: routed, routable: true };
  }
  const refused = answers.filter((entry) => entry.answer === "refused").length;
  if (answers.length > 0 && refused * 2 > answers.length) {
    return { provider: null, routable: false };
  }
  return { provider: null, routable: null };
};

/**
 * What one Relay quote answer means: true (a route), false (Relay refused),
 * or null (throttled, down, unreachable): ask again later, store nothing.
 */
export const relayRouteFromStatus = (status: number): boolean | null => {
  if (status >= 200 && status < 300) {
    return true;
  }
  if (status >= 400 && status < 500 && status !== 429) {
    return false;
  }
  return null;
};

/** Stable 0–1 fraction from the address, so a round's answers expire apart. */
const spreadFraction = (contract: string): number => {
  let hash = 0;
  for (let index = 0; index < contract.length; index++) {
    hash = (hash * 31 + contract.charCodeAt(index)) >>> 0;
  }
  return (hash % 1000) / 1000;
};

export const routeTtlSeconds = (
  contract: string,
  routable: boolean | null
): number => {
  const base =
    routable === true ? ROUTE_OK_TTL_SECONDS : ROUTE_REFUSED_TTL_SECONDS;
  return Math.round(base * (1 - ROUTE_TTL_SPREAD * spreadFraction(contract)));
};

const ageSeconds = (checkedAt: string | null, nowMs: number): number => {
  if (!checkedAt) {
    return Number.POSITIVE_INFINITY;
  }
  const at = Date.parse(checkedAt);
  return Number.isFinite(at) ? (nowMs - at) / 1000 : Number.POSITIVE_INFINITY;
};

/** Never-checked contracts first, then answers older than a day, oldest first. */
export const pickDue = (
  rows: StockMarketRow[],
  kind: "liquidity" | "route",
  nowMs: number,
  limit: number
): string[] =>
  rows
    .map((row) => {
      const checkedAt =
        kind === "liquidity" ? row.liquidity_checked_at : row.route_checked_at;
      const ttl =
        kind === "liquidity"
          ? LIQUIDITY_TTL_SECONDS
          : routeTtlSeconds(row.contract_address, row.relay_routable);
      return {
        age: ageSeconds(checkedAt, nowMs),
        contract: row.contract_address,
        ttl
      };
    })
    .filter((entry) => entry.age > entry.ttl)
    .sort((left, right) => right.age - left.age)
    .slice(0, limit)
    .map((entry) => entry.contract);
