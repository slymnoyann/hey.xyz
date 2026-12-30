import type { StockRange } from "@/helpers/tokenizedStocks";
import type { TranslationKey } from "@/i18n/createTranslator";

/** Spoken names of the ranges; the buttons print the short form everyone knows. */
export const STOCK_RANGE_NAME_KEYS: Record<StockRange, TranslationKey> = {
  "1D": "tokenizedStock.range.1D",
  "1M": "tokenizedStock.range.1M",
  "1Y": "tokenizedStock.range.1Y",
  "5D": "tokenizedStock.range.5D",
  "5Y": "tokenizedStock.range.5Y",
  "6M": "tokenizedStock.range.6M",
  MAX: "tokenizedStock.range.MAX",
  YTD: "tokenizedStock.range.YTD"
};
