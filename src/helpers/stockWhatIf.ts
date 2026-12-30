import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import { resolveLocaleTag } from "@/helpers/intl/localeTag";
import type { StockPriceLine } from "@/helpers/stockPriceLine";
import type { StockRange } from "@/helpers/tokenizedStocks";
import type { Locale } from "@/i18n/types";

/**
 * "What if you had bought?": a sum put into a stock some years ago, and what it
 * would be worth on any day since. Price only, the way the chart shows it.
 */

/**
 * The stretches on offer. Months are left out: a token's own price feed can be
 * younger than that, and a "month" that starts last week is not one.
 */
export const WHAT_IF_PERIODS = [
  "1Y",
  "5Y",
  "MAX"
] as const satisfies readonly StockRange[];

export type WhatIfPeriod = (typeof WHAT_IF_PERIODS)[number];

export const WHAT_IF_DEFAULT_PERIOD: WhatIfPeriod = "5Y";

export const WHAT_IF_AMOUNTS = [100, 500, 1000] as const;

/** Companies most people know by their logo, in the order they are shown. */
const WELL_KNOWN_TICKERS = [
  "NVDA",
  "AAPL",
  "TSLA",
  "AMZN",
  "GOOGL",
  "MSFT",
  "META",
  "NFLX",
  "AMD",
  "PLTR",
  "SPOT",
  "MSTR"
] as const;

/**
 * What the page opens on, known before the catalog is: every token is named
 * after its ticker with a "c" behind it.
 */
export const FIRST_WHAT_IF_SYMBOL = `${WELL_KNOWN_TICKERS[0]}c`;

/** Years of history come from the share itself, so a token without a feed counts. */
export const pickWhatIfTokens = <T extends { ticker: string }>(
  tokens: readonly T[]
): T[] =>
  WELL_KNOWN_TICKERS.flatMap(
    (ticker) => tokens.find((token) => token.ticker === ticker) ?? []
  );

const YEAR_MS = 365.25 * 24 * 60 * 60 * 1000;

/**
 * "5 years ago" in the reader's language. Read off the data rather than the
 * button: "since the start" is 42 years for one company and 6 for another.
 */
export const formatWhatIfAge = (
  { first, last }: Pick<StockPriceLine, "first" | "last">,
  locale: Locale
): string => {
  const years = (last.timeMs - first.timeMs) / YEAR_MS;
  const formatter = new Intl.RelativeTimeFormat(resolveLocaleTag(locale), {
    numeric: "always"
  });

  return years < 0.95
    ? formatter.format(-Math.max(1, Math.round(years * 12)), "month")
    : formatter.format(-Math.round(years), "year");
};

/** What a dollar put in at the start of the line became by its end. */
export const whatIfMultiple = ({
  first,
  last
}: Pick<StockPriceLine, "first" | "last">): number => last.value / first.value;

/** Cents stop mattering once the figure has five digits. */
export const formatWhatIfMoney = (value: number, locale: Locale): string => {
  const digits = value >= 10_000 ? 0 : 2;

  return formatStockCurrency(value, locale, {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits
  });
};
