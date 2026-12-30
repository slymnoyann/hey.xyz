import { useMemo, useState } from "react";
import { STOCK_RANGE_NAME_KEYS } from "@/components/Stock/stockRangeNames";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import {
  formatStockAxisLabel,
  formatStockPointTime
} from "@/helpers/intl/formatStockDateTime";
import {
  buildStockPriceLine,
  fillsRange,
  type StockPriceSpot,
  sketchStockLine
} from "@/helpers/stockPriceLine";
import {
  formatStockSymbol,
  isStockRange,
  resolveStockDisplayPrice,
  type StockRange,
  type TokenizedStockCatalogToken
} from "@/helpers/tokenizedStocks";
import { spokenCompanyName } from "@/helpers/tokenizedStockTrade/portfolioShare";
import { useLocale } from "@/hooks/useLocale";
import useTokenizedStock from "@/hooks/useTokenizedStock";
import { formatTranslation } from "@/i18n/formatTranslation";

/**
 * Everything a price card says about one stock: its price now or under the
 * finger, the change since the period began, and the line itself. The stock's
 * page and the card in a post read it from here, so they never disagree.
 */
const useStockPriceView = (
  token: TokenizedStockCatalogToken,
  range: StockRange
) => {
  const { locale, t } = useLocale();
  const [reading, setReading] = useState<StockPriceSpot | null>(null);
  const { data, isError, refetch } = useTokenizedStock(token.symbol, range);
  // The last answer stays until the next one lands, another stock's included:
  // none of that one's figures may be printed here.
  const detail = data?.symbol === token.symbol ? data : null;
  const loadedRange = data?.range ?? "";
  // Until a new range lands, the figures still describe the one on screen.
  const shownRange: StockRange = isStockRange(loadedRange)
    ? loadedRange
    : range;
  // A year ends on the day it began; only the year tells the two ends apart.
  const axisRange: StockRange = shownRange === "1Y" ? "MAX" : shownRange;
  const lastLine = useMemo(
    () => (data ? buildStockPriceLine(data.series) : null),
    [data]
  );
  const sketch = useMemo(() => sketchStockLine(token.spark7d), [token.spark7d]);
  const ownLine = detail ? lastLine : null;
  // Until the first answer the line is the week the catalog already knows, in
  // grey: the real one bends out of it, and there is never an empty box.
  const isWaiting = !detail && !isError;
  const line = isWaiting ? (sketch ?? lastLine) : ownLine;
  const price = resolveStockDisplayPrice(
    detail?.price ?? null,
    token.price,
    token.priceIsStale ?? false
  );
  const money = (value: number) =>
    formatStockCurrency(value, locale, {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2
    });
  const spot = ownLine ? reading : null;
  const value = spot?.value ?? price?.value ?? ownLine?.last.value ?? null;
  const change = ownLine && value !== null ? value - ownLine.first.value : null;
  const axisLabelOf = (point: StockPriceSpot) =>
    formatStockAxisLabel(point.timeMs, locale, axisRange);
  const momentOf = (point: StockPriceSpot) =>
    formatStockPointTime(point.timeMs, locale, shownRange);
  // Too young a feed for the range is named by its days, not by the button.
  const isPeriodNamed = !ownLine || fillsRange(ownLine, shownRange);
  const period =
    ownLine && !isPeriodNamed
      ? `${axisLabelOf(ownLine.first)} – ${axisLabelOf(ownLine.last)}`
      : t(STOCK_RANGE_NAME_KEYS[shownRange]);
  const symbol = formatStockSymbol(token.symbol);
  const tone: "down" | "flat" | "up" = ownLine
    ? ownLine.last.value > ownLine.first.value
      ? "up"
      : ownLine.last.value < ownLine.first.value
        ? "down"
        : "flat"
    : "flat";

  return {
    axisLabelOf,
    change,
    changePercent:
      ownLine && change !== null ? (change / ownLine.first.value) * 100 : null,
    chartLabel: ownLine
      ? formatTranslation(t("tokenizedStock.chartSummary"), {
          from: money(ownLine.first.value),
          range: period,
          symbol,
          to: money(ownLine.last.value)
        })
      : t("tokenizedStock.chartLoading"),
    detail,
    isError,
    /** False when the prices are too few for the range and its days name it. */
    isPeriodNamed,
    /** Another range is on its way; the last one stays until it is here. */
    isUpdating: detail !== null && shownRange !== range,
    /** No answer for this stock yet: the line is only a sketch. */
    isWaiting,
    line,
    momentOf,
    money,
    name: spokenCompanyName(detail?.name ?? token.name),
    period,
    price,
    reading: spot,
    refetch,
    setReading,
    symbol,
    tone,
    value
  };
};

export default useStockPriceView;
