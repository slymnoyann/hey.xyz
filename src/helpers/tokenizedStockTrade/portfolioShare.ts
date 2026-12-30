import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import {
  roundUsdToCents,
  stockHoldingAmountToNumber,
  stockHoldingValueUsd
} from "@/helpers/tokenizedStockTrade/holdings";
import type { Locale } from "@/i18n/types";

/**
 * Stock share posts are English whatever the app's language — same rule as
 * trade receipts: the feed audience reads them, not only the author.
 */
const SHARE_LOCALE: Locale = "en";

/** The link stays bare: the renderer linkifies it, and X needs it that way. */
const STOCK_PAGE_URL = "https://hey.xyz/stock";

/** Holdings a portfolio post names; the attached chart shows the rest. */
const NAMED_HOLDINGS = 3;

export interface StockPortfolioShareHolding {
  balance: bigint;
  decimals: number;
  name: string;
  price: number | null;
}

const joinWithAnd = (items: readonly string[]): string =>
  items.length < 2
    ? (items[0] ?? "")
    : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;

/** Legal forms a sentence does without: "Alphabet Inc." reads "Alphabet". */
const LEGAL_SUFFIX_PATTERN =
  /[\s,]+(?:&\s+)?(?:inc|incorporated|corp|corporation|co|company|ltd|limited|plc|pbc|llc|holdings?|class\s+[a-c]|n\.?v|s\.?a|ag|se)\.?$/i;

/** The name people say, from the registered one the catalog carries. */
export const spokenCompanyName = (name: string): string => {
  let spoken = name.trim();

  // "Eli Lilly & Co., Inc." carries two.
  while (LEGAL_SUFFIX_PATTERN.test(spoken)) {
    spoken = spoken.replace(LEGAL_SUFFIX_PATTERN, "");
  }

  spoken = spoken.replace(/^the\s+/i, "");

  // The one web address among them that nobody says (JD.com is said so).
  return spoken === "Amazon.com" ? "Amazon" : spoken || name;
};

/**
 * Composer draft for the current portfolio: how many stocks, and the biggest
 * ones by share. No dollar figure, like the chart that goes with it.
 *
 * Example:
 * I own 12 tokenized stocks on Base. My biggest holdings are Meta Platforms
 * (24%), Alphabet (20%) and Robinhood Markets (6%).
 * Build your own portfolio on Hey: https://hey.xyz/stock
 */
export const buildStockPortfolioShareText = (
  holdings: readonly StockPortfolioShareHolding[]
): string => {
  const held = holdings
    .filter((holding) => stockHoldingAmountToNumber(holding) > 0)
    .map((holding) => ({
      name: spokenCompanyName(holding.name),
      valueUsd: roundUsdToCents(
        stockHoldingValueUsd(holding, holding.price) ?? 0
      )
    }))
    .sort((left, right) => right.valueUsd - left.valueUsd);
  const totalUsd = held.reduce((sum, { valueUsd }) => sum + valueUsd, 0);
  const cta = `Build your own portfolio on Hey: ${STOCK_PAGE_URL}`;

  if (held.length === 1) {
    return `I own tokenized ${held[0].name} stock on Base.\n${cta}`;
  }

  const named = held
    .filter(({ valueUsd }) => valueUsd > 0)
    .slice(0, NAMED_HOLDINGS)
    .map(({ name, valueUsd }) => {
      const percent = Math.round((valueUsd / totalUsd) * 100);

      return `${name} (${percent < 1 ? "under 1" : percent}%)`;
    });
  const intro = `I own ${formatLocaleNumber(held.length, {}, SHARE_LOCALE)} tokenized stocks on Base${named.length > 0 && named.length === held.length ? `: ${joinWithAnd(named)}` : ""}.`;
  const biggest =
    named.length === 0 || named.length === held.length
      ? ""
      : named.length === 1
        ? ` My biggest holding is ${named[0]}.`
        : ` My biggest holdings are ${joinWithAnd(named)}.`;

  return `${intro}${biggest}\n${cta}`;
};

export interface StockPnlShareSource {
  /** The held position up the most against its cost. */
  best: { name: string; percent: number } | null;
  netUsd: number;
  returnPercent: number | null;
}

const sharePercent = (value: number): string => {
  // Same rounding as the card, so the post and its image agree.
  const digits = Math.abs(value) >= 100 ? 0 : 2;

  return `${formatLocaleNumber(
    Math.abs(value),
    { maximumFractionDigits: digits, minimumFractionDigits: digits },
    SHARE_LOCALE
  )}%`;
};

/**
 * Composer draft that goes with the PnL card. `showAmounts` follows the card's
 * own switch: with the dollar figures off the image, the post must not print
 * them either.
 *
 * Example:
 * I'm up 1.61% (+$8.19) on tokenized stocks. Best performer: AppLovin, +115%.
 * Trade stocks on Hey: https://hey.xyz/stock
 */
export const buildStockPnlShareText = (
  { best, netUsd, returnPercent }: StockPnlShareSource,
  showAmounts: boolean
): string => {
  const isUp = netUsd > 0;
  const amount = `${isUp ? "+" : "−"}${formatStockCurrency(
    Math.abs(netUsd),
    SHARE_LOCALE,
    { maximumFractionDigits: 2, minimumFractionDigits: 2 }
  )}`;
  const result =
    roundUsdToCents(netUsd) === 0
      ? "I'm breaking even on tokenized stocks."
      : returnPercent === null
        ? showAmounts
          ? `My net PnL on tokenized stocks is ${amount}.`
          : `I'm ${isUp ? "up" : "down"} on tokenized stocks.`
        : `I'm ${isUp ? "up" : "down"} ${sharePercent(returnPercent)}${showAmounts ? ` (${amount})` : ""} on tokenized stocks.`;
  const highlight =
    best && best.percent > 0
      ? ` Best performer: ${spokenCompanyName(best.name)}, +${sharePercent(best.percent)}.`
      : "";

  return `${result}${highlight}\nTrade stocks on Hey: ${STOCK_PAGE_URL}`;
};
