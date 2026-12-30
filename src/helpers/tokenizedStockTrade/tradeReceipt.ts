import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { formatStockUnitPrice } from "@/helpers/intl/formatStockCurrency";
import { buildStockDetailPath } from "@/helpers/tokenizedStocks";
import type {
  StockTradeCashAsset,
  StockTradeSide
} from "@/helpers/tokenizedStockTrade/swap";
import type { Locale } from "@/i18n/types";

/**
 * What a filled order leaves on screen.
 *
 * The legs are kept as the numbers they came off the chain as, not as formatted
 * strings, so each surface can state them its own way: the receipt reads them
 * back in the app's language, while the post it shares is English. They are
 * frozen here rather than read back out of live state because the panel's quote
 * keeps ticking after the swap lands — the poll that refreshes balances also
 * refreshes the pool — and a receipt that followed it would quietly reprint the
 * order as something other than what the user signed.
 */
export interface StockTradeReceipt {
  /** What the wallet settled, in the asset it settled in. */
  cashAmount: number;
  /** Whether the order settled in ETH or USDC — cost basis is always USD. */
  cashAsset: StockTradeCashAsset;
  cashSymbol: string;
  hash: string;
  /** Whether the trade took an approval, so the receipt lists the step. */
  includesApproval: boolean;
  side: StockTradeSide;
  /** Display symbol, `$` included. */
  symbol: string;
  /** How much stock changed hands. */
  tokenAmount: number;
  /** Dollars per share this order filled at, or null when it cannot be told. */
  unitPriceUsd: number | null;
}

type StockTradeShareSource = Pick<
  StockTradeReceipt,
  | "cashAmount"
  | "cashSymbol"
  | "side"
  | "symbol"
  | "tokenAmount"
  | "unitPriceUsd"
>;

/**
 * The post a trade shares is English whatever the app's language.
 *
 * It is read by whoever sees it in the feed, not by the person who wrote it, and
 * a sentence that changed language with its author would make the same trade
 * read differently across the app. The amounts are formatted in English too, so
 * the line does not mix a Turkish decimal comma into an English sentence.
 */
const SHARE_LOCALE: Locale = "en";

const SHARE_AMOUNT_FORMAT: Intl.NumberFormatOptions = {
  maximumFractionDigits: 6
};

/**
 * The mention is written `@lens/hey` rather than `@hey`: the composer only turns
 * a namespaced handle into a mention atom, and the namespaced form is what the
 * indexer resolves back to the account. Written short, the handle stays plain
 * text and the reader's spellchecker underlines it.
 */
const HEY_MENTION = "@lens/hey";

const SHARE_VERB: Record<StockTradeSide, string> = {
  buy: "bought",
  sell: "sold"
};

/**
 * The sentence the composer opens with, so the post is ready rather than blank.
 *
 * A trade whose price could not be worked out shares the order without a price
 * rather than with a hole in the sentence where it should have been.
 */
export const buildStockTradeShareText = ({
  cashAmount,
  cashSymbol,
  side,
  symbol,
  tokenAmount,
  unitPriceUsd
}: StockTradeShareSource): string => {
  const amount = (value: number) =>
    formatLocaleNumber(value, SHARE_AMOUNT_FORMAT, SHARE_LOCALE);
  const price =
    unitPriceUsd === null
      ? ""
      : ` at ${formatStockUnitPrice(unitPriceUsd, SHARE_LOCALE)} per share`;

  return `I ${SHARE_VERB[side]} ${amount(tokenAmount)} ${symbol}${price} for ${amount(cashAmount)} ${cashSymbol} on ${HEY_MENTION}.\nSee the chart and trade it: https://hey.xyz${buildStockDetailPath(symbol)}`;
};
