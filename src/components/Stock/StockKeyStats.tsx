import type { CSSProperties } from "react";
import { Caption } from "@/components/Shared/UI/Typography";
import cn from "@/helpers/cn";
import {
  formatStockCompactUsd,
  formatStockCurrency
} from "@/helpers/intl/formatStockCurrency";
import {
  formatStockTimestampMs,
  formatStockUpdatedAt
} from "@/helpers/intl/formatStockDateTime";
import { formatStockPercent } from "@/helpers/intl/formatStockPercent";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import {
  STOCK_DEFAULT_RANGE,
  type TokenizedStockCatalogToken
} from "@/helpers/tokenizedStocks";
import { isUsMarketOpen } from "@/helpers/usMarketStatus";
import { useLocale } from "@/hooks/useLocale";
import useTokenizedStock from "@/hooks/useTokenizedStock";
import { formatTranslation } from "@/i18n/formatTranslation";
import "@/components/Stock/stock.css";

/** A gap this small is quote noise, not a premium or a discount. */
const PREMIUM_IN_LINE_PERCENT = 0.25;

const hasNumber = (value: number | null | undefined): value is number =>
  typeof value === "number" && Number.isFinite(value);

/**
 * How far the token's pool price on Base sits from what the share is worth.
 * Buyers want to know whether the price they are about to pay is fair, and the
 * NAV alone cannot tell them: the pool can trade above or below it.
 */
const StockPremium = ({ percent }: { percent: number }) => {
  const { locale, t } = useLocale();
  const magnitude = Math.abs(percent);
  const formatted = formatStockPercent(magnitude, locale);
  const label =
    magnitude < PREMIUM_IN_LINE_PERCENT
      ? t("stock.premium.inLine")
      : formatTranslation(
          t(percent > 0 ? "stock.premium.above" : "stock.premium.below"),
          { percent: formatted }
        );

  return (
    <div className="space-y-0.5">
      <p className="flex items-center gap-2 font-medium text-sm text-text-primary">
        <span
          aria-hidden
          className={cn(
            "size-2 shrink-0 rounded-full",
            magnitude < PREMIUM_IN_LINE_PERCENT
              ? "bg-success-500"
              : magnitude < 2
                ? "bg-text-tertiary"
                : "bg-warning-500"
          )}
        />
        {label}
      </p>
      <Caption className="text-pretty text-text-tertiary text-xs">
        {t("stock.premium.hint")}
      </Caption>
    </div>
  );
};

/**
 * Where today's price sits between a low and a high. Two numbers with a dash
 * between them left that to the reader.
 */
const RangeBar = ({
  high,
  label,
  low,
  print,
  value
}: {
  high: number;
  label: string;
  low: number;
  print: (value: number) => string;
  value: number;
}) => {
  const share = Math.min(1, Math.max(0, (value - low) / (high - low || 1)));

  return (
    <div className="min-w-0">
      <p className="text-sm text-text-secondary">{label}</p>
      <div
        aria-hidden
        className="relative mt-2.5 h-1.5 rounded-full bg-linear-to-r from-danger-500/30 via-text-tertiary/20 to-success-500/40 [container-type:inline-size]"
      >
        <span
          className="stock-mark-in absolute top-1/2 left-0 size-0"
          style={{ "--stock-mark": share } as CSSProperties}
        >
          <span className="absolute -inset-1.5 rounded-full bg-text-primary ring-[3px] ring-surface-raised" />
        </span>
      </div>
      <p className="mt-2 flex justify-between gap-2 font-semibold text-text-primary text-xs tabular-nums">
        <span>{print(low)}</span>
        <span>{print(high)}</span>
      </p>
    </div>
  );
};

/**
 * Day and 52-week range, previous close, and the token's own market on Base
 * (pool depth, 24h volume, premium to fair value). Reads the default range's
 * detail, which the card above has already loaded, so it costs no request.
 * Renders nothing until at least one figure is known.
 */
const StockKeyStats = ({ token }: { token: TokenizedStockCatalogToken }) => {
  const { locale, t } = useLocale();
  const { data: detail } = useTokenizedStock(token.symbol, STOCK_DEFAULT_RANGE);
  const stats = detail?.stats ?? null;

  if (!stats) {
    return null;
  }

  const money = (value: number) =>
    formatStockCurrency(value, locale, {
      maximumFractionDigits: 2,
      minimumFractionDigits: 2
    });
  const price = detail?.price?.value ?? token.price;
  const updatedAtMs = formatStockTimestampMs(detail?.price?.updatedAt ?? null);
  const ranges = [
    {
      high: stats.dayHigh,
      label: t("stock.stats.dayRange"),
      low: stats.dayLow
    },
    {
      high: stats.yearHigh,
      label: t("stock.stats.yearRange"),
      low: stats.yearLow
    }
  ].flatMap(({ high, label, low }) =>
    hasNumber(high) && hasNumber(low) && high > low
      ? [{ high, label, low }]
      : []
  );
  const figures = [
    {
      label: t("stock.stats.previousClose"),
      print: money,
      value: stats.previousClose
    },
    {
      label: t("stock.stats.liquidity"),
      print: (value: number) => formatStockCompactUsd(value, locale),
      value: stats.liquidityUsd
    },
    {
      label: t("stock.stats.volume"),
      print: (value: number) => formatStockCompactUsd(value, locale),
      value: stats.volume24hUsd
    }
  ].flatMap(({ label, print, value }) =>
    hasNumber(value) ? [{ label, text: print(value) }] : []
  );
  const premium = stats.premiumPercent;

  if (ranges.length + figures.length === 0 && !hasNumber(premium)) {
    return null;
  }

  return (
    <section className={cn(SURFACE_CARD_CLASS, "space-y-4 p-4 sm:p-5")}>
      <h2 className="font-bold text-lg text-text-primary tracking-tight">
        {t("stock.stats.title")}
      </h2>
      {ranges.length > 0 && price !== null ? (
        <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {ranges.map((range) => (
            <RangeBar
              key={range.label}
              print={money}
              value={price}
              {...range}
            />
          ))}
        </div>
      ) : null}
      {figures.length > 0 ? (
        <dl className="divide-y divide-border-subtle text-sm">
          {figures.map(({ label, text }) => (
            <div
              className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
              key={label}
            >
              <dt className="text-text-secondary">{label}</dt>
              <dd className="text-right font-semibold text-text-primary tabular-nums">
                {text}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {hasNumber(premium) ? <StockPremium percent={premium} /> : null}
      <Caption className="text-pretty text-text-tertiary text-xs">
        {updatedAtMs === null
          ? null
          : `${formatTranslation(
              t(
                isUsMarketOpen()
                  ? "tokenizedStock.updatedAt"
                  : "tokenizedStock.lastClose"
              ),
              { time: formatStockUpdatedAt(updatedAtMs, locale) }
            )}. `}
        {t("stock.stats.source")}
      </Caption>
    </section>
  );
};

export default StockKeyStats;
