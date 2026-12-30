/**
 * Dividends and splits for one tokenized stock, read through the same-origin
 * `/stocks?actions=` proxy (`public/stocks.php`). Coinbase applies both by
 * changing the token's multiplier, never its balance: a dividend is reinvested
 * into more shares per token, a split multiplies them. This module only turns
 * that payload into the numbers a row prints; it pulls no `viem`.
 */

import { TOKENIZED_STOCK_TIMEOUT_MS } from "@/helpers/tokenizedStocks";

export type StockCorporateActionType = "dividend" | "split" | "other";
export type StockCorporateActionStatus = "announced" | "applied";

export interface StockCorporateAction {
  id: string;
  type: StockCorporateActionType;
  description: string;
  status: StockCorporateActionStatus;
  announcedAt: string | null;
  appliedAt: string | null;
  exDate: string | null;
  paymentDate: string | null;
  effectiveDate: string | null;
  dividendPerShare: number | null;
  splitNumerator: number | null;
  splitDenominator: number | null;
  multiplierBefore: number | null;
  multiplierAfter: number | null;
  txHash: string | null;
}

const TX_HASH_PATTERN = /^0x[0-9a-fA-F]{64}$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}/;

/** Bumped when the payload shape changes. */
const STOCK_CORPORATE_ACTIONS_QUERY_VERSION = 1;

/** Dividends land a few times a year; an hour keeps a long session honest. */
export const STOCK_CORPORATE_ACTIONS_STALE_MS = 60 * 60 * 1000;

export const stockCorporateActionsQueryKey = (symbol: string) => [
  "tokenized-stock-corporate-actions",
  STOCK_CORPORATE_ACTIONS_QUERY_VERSION,
  symbol.toUpperCase()
];

export const buildStockCorporateActionsRequestUrl = (symbol: string): string =>
  `/stocks?actions=${encodeURIComponent(symbol.replace(/^\$/, ""))}`;

const positiveOrNull = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : null;

const stringOrNull = (value: unknown): string | null =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : null;

const dateOrNull = (value: unknown): string | null => {
  const text = stringOrNull(value);
  return text && ISO_DATE_PATTERN.test(text) ? text : null;
};

/** Drops anything the server did not shape, so a row never prints garbage. */
export const parseStockCorporateActions = (
  payload: unknown
): StockCorporateAction[] => {
  const raw =
    payload && typeof payload === "object" && "actions" in payload
      ? (payload as { actions: unknown }).actions
      : null;

  if (!Array.isArray(raw)) {
    return [];
  }

  const actions: StockCorporateAction[] = [];

  for (const item of raw) {
    if (!item || typeof item !== "object") {
      continue;
    }

    const record = item as Record<string, unknown>;
    const id = stringOrNull(record.id);

    if (!id) {
      continue;
    }

    const type: StockCorporateActionType =
      record.type === "dividend" || record.type === "split"
        ? record.type
        : "other";
    const txHash = stringOrNull(record.txHash);

    actions.push({
      announcedAt: stringOrNull(record.announcedAt),
      appliedAt: stringOrNull(record.appliedAt),
      description: stringOrNull(record.description) ?? "",
      dividendPerShare: positiveOrNull(record.dividendPerShare),
      effectiveDate: dateOrNull(record.effectiveDate),
      exDate: dateOrNull(record.exDate),
      id,
      multiplierAfter: positiveOrNull(record.multiplierAfter),
      multiplierBefore: positiveOrNull(record.multiplierBefore),
      paymentDate: dateOrNull(record.paymentDate),
      splitDenominator: positiveOrNull(record.splitDenominator),
      splitNumerator: positiveOrNull(record.splitNumerator),
      status: record.status === "applied" ? "applied" : "announced",
      txHash: txHash && TX_HASH_PATTERN.test(txHash) ? txHash : null,
      type
    });
  }

  return actions;
};

export const fetchStockCorporateActions = async (
  symbol: string,
  signal?: AbortSignal
): Promise<StockCorporateAction[]> => {
  const timeoutController = new AbortController();
  const timeoutId = setTimeout(
    () => timeoutController.abort(),
    TOKENIZED_STOCK_TIMEOUT_MS
  );
  const handleAbort = () => timeoutController.abort();
  signal?.addEventListener("abort", handleAbort, { once: true });

  try {
    const response = await fetch(buildStockCorporateActionsRequestUrl(symbol), {
      cache: "default",
      headers: { accept: "application/json" },
      method: "GET",
      signal: timeoutController.signal
    });

    if (response.status === 400) {
      return [];
    }

    if (!response.ok) {
      throw new Error(`Corporate actions request failed (${response.status})`);
    }

    return parseStockCorporateActions(await response.json());
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", handleAbort);
  }
};

/**
 * How much the shares behind each token grew, as a fraction (0.0005 = +0.05%).
 * Null until the multiplier change is applied.
 */
export const stockCorporateActionShareGrowth = (
  action: StockCorporateAction
): number | null => {
  if (action.multiplierBefore === null || action.multiplierAfter === null) {
    return null;
  }

  return action.multiplierAfter / action.multiplierBefore - 1;
};

/**
 * Shares a holder gained from the most recent applied action. Only valid for
 * the newest applied one: today's share count already includes every later
 * change, so undoing an older one from it would be wrong.
 */
export const stockCorporateActionSharesGained = (
  action: StockCorporateAction,
  currentShares: number
): number | null => {
  if (
    action.status !== "applied" ||
    action.multiplierBefore === null ||
    action.multiplierAfter === null ||
    !Number.isFinite(currentShares) ||
    currentShares <= 0
  ) {
    return null;
  }

  const gained =
    currentShares * (1 - action.multiplierBefore / action.multiplierAfter);

  return gained > 0 ? gained : null;
};

/** The newest applied action, which the list already orders first. */
export const latestAppliedStockCorporateAction = (
  actions: readonly StockCorporateAction[]
): StockCorporateAction | null =>
  actions.find((action) => action.status === "applied") ?? null;

/** The date a row leads with: when it took effect, else when it will. */
export const stockCorporateActionDate = (
  action: StockCorporateAction
): string | null =>
  action.status === "applied"
    ? (action.appliedAt ?? action.paymentDate ?? action.effectiveDate)
    : (action.exDate ??
      action.effectiveDate ??
      action.paymentDate ??
      action.announcedAt);

export const buildStockCorporateActionTxUrl = (
  action: StockCorporateAction
): string | null =>
  action.txHash ? `https://basescan.org/tx/${action.txHash}` : null;
