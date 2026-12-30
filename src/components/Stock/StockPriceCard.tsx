import { ChartBarIcon, ClockIcon } from "@heroicons/react/24/outline";
import { type ReactNode, type Ref, useEffect, useState } from "react";
import Skeleton from "@/components/Shared/Skeleton";
import TokenizedStockTradeLinks from "@/components/Shared/TokenizedStock/TokenizedStockTradeLinks";
import RollingNumber from "@/components/Shared/UI/RollingNumber";
import Segments from "@/components/Shared/UI/Segments";
import { Caption, Text } from "@/components/Shared/UI/Typography";
import { formatSignedPercent } from "@/components/Stock/StockChange";
import StockLogo from "@/components/Stock/StockLogo";
import StockMarketStatus from "@/components/Stock/StockMarketStatus";
import StockPriceChart from "@/components/Stock/StockPriceChart";
import { STOCK_RANGE_NAME_KEYS } from "@/components/Stock/stockRangeNames";
import { STOCK_LOGO_TRANSITION } from "@/components/Stock/useStockMorph";
import useStockPriceView from "@/components/Stock/useStockPriceView";
import cn from "@/helpers/cn";
import { shouldSkipNetworkPrefetch } from "@/helpers/navigation/prefetchGuards";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import {
  SURFACE_CARD_CLASS,
  SURFACE_WELL_CLASS
} from "@/helpers/surfaceLayers";
import {
  STOCK_DEFAULT_RANGE,
  STOCK_PREFETCH_RANGES,
  STOCK_RANGES,
  type StockRange,
  type TokenizedStockCatalogToken
} from "@/helpers/tokenizedStocks";
import { isUsMarketOpen } from "@/helpers/usMarketStatus";
import { useLocale } from "@/hooks/useLocale";
import { usePrefetchTokenizedStock } from "@/hooks/useTokenizedStock";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useStockBuyStore } from "@/store/non-persisted/modal/useStockBuyStore";
import "@/components/Stock/stock.css";

interface StockPriceCardProps {
  /** The reader's holding, right above the buttons that change it. */
  children?: ReactNode;
  /** The big price: once it scrolls away, the page's header carries it. */
  priceRef?: Ref<HTMLDivElement>;
  token: TokenizedStockCatalogToken;
}

/**
 * The top of a stock's page: who, how much, which way, and the two buttons.
 * Reading the chart turns the big price itself back to that moment, so there is
 * one figure to look at and no box following the finger.
 */
const StockPriceCard = ({ children, priceRef, token }: StockPriceCardProps) => {
  const { locale, t } = useLocale();
  const [range, setRange] = useState<StockRange>(STOCK_DEFAULT_RANGE);
  const prefetchStock = usePrefetchTokenizedStock();
  const { asked, settle } = useStockBuyStore();
  const {
    axisLabelOf,
    change,
    changePercent,
    chartLabel,
    detail,
    isUpdating,
    isWaiting,
    line,
    momentOf,
    money,
    name,
    period,
    price,
    reading,
    setReading,
    symbol,
    tone,
    value
  } = useStockPriceView(token, range);
  const isOpen = isUsMarketOpen();

  useEffect(() => {
    if (!detail || shouldSkipNetworkPrefetch()) {
      return;
    }

    return scheduleIdle(() => {
      for (const option of STOCK_PREFETCH_RANGES) {
        prefetchStock(token.symbol, option);
      }
    });
  }, [detail, prefetchStock, token.symbol]);

  return (
    <section
      aria-label={formatTranslation(t("tokenizedStock.cardAria"), { symbol })}
      className={cn(SURFACE_CARD_CLASS, "overflow-hidden p-4 sm:p-5")}
    >
      {/* Who on the left, how much on the right, as on the card in a post. Two
          lines that both sides stand on, as tall as the logo. */}
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] grid-rows-[1.75rem_1rem] items-baseline gap-x-3 gap-y-1 sm:grid-rows-[2rem_1.25rem]">
        <StockLogo
          className="row-span-2 size-12 self-center rounded-control ring-1 ring-border-subtle sm:size-14"
          iconUrl={detail?.iconUrl ?? token.iconUrl}
          isEager
          isPageLogo
          name={name}
          pixels={56}
          style={{ viewTransitionName: STOCK_LOGO_TRANSITION }}
        />
        <p
          className="truncate font-bold text-lg text-text-primary tracking-tight sm:text-2xl"
          title={name}
        >
          {name}
        </p>
        <div className="text-right" ref={priceRef}>
          {value === null ? null : (
            <RollingNumber
              className="font-bold text-3xl text-text-primary leading-none tracking-tight sm:text-4xl"
              isInstant={reading !== null}
              text={money(value)}
            />
          )}
        </div>
        <p className="flex h-4 min-w-0 items-center gap-1.5 text-text-secondary text-xs sm:h-5 sm:text-sm">
          <span className="shrink-0 font-medium">{symbol}</span>
          {/* A phone says it under the chart, where it has the room. */}
          <span aria-hidden className="hidden text-text-tertiary sm:inline">
            ·
          </span>
          <StockMarketStatus className="hidden sm:inline-flex" />
        </p>
        {/* One line in both states, so nothing below ever moves. */}
        <div className="flex h-4 items-center justify-end gap-1.5 whitespace-nowrap text-xs tabular-nums sm:h-5 sm:text-sm">
          {value !== null && change !== null && changePercent !== null ? (
            <>
              {/* The days themselves only where they fit: the axis below prints
                  them too. */}
              <span className="hidden text-text-secondary sm:inline">
                {period}
              </span>
              <span
                className={cn(
                  "font-semibold",
                  change > 0
                    ? "text-success-text"
                    : change < 0
                      ? "text-danger-text"
                      : "text-text-secondary"
                )}
              >
                {`${change > 0 ? "+" : change < 0 ? "−" : ""}${money(Math.abs(change))} (${formatSignedPercent(changePercent, locale)})`}
              </span>
            </>
          ) : isWaiting ? (
            <Skeleton className="h-3.5 w-24 rounded" />
          ) : null}
        </div>
      </div>

      {value === null ? (
        <div className={cn(SURFACE_WELL_CLASS, "mt-4 px-3 py-2.5")}>
          <Text className="font-medium">
            {t("tokenizedStock.priceUnavailable")}
          </Text>
          <Caption className="mt-1">
            {formatTranslation(t("tokenizedStock.priceUnavailableBody"), {
              name
            })}
          </Caption>
        </div>
      ) : null}
      {price?.stale && isOpen ? (
        <p className="mt-2 flex items-center justify-end gap-1 text-text-tertiary text-xs">
          <ClockIcon aria-hidden className="size-icon-2xs shrink-0" />
          {t("tokenizedStock.staleNotice")}
        </p>
      ) : null}

      {line ? (
        <>
          {/* The highest price stands above its point, and so does the moment
              under the finger. */}
          <div className="mt-9">
            <StockPriceChart
              cursorLabel={reading ? momentOf(reading) : undefined}
              isLive={isOpen}
              isSketch={isWaiting}
              isUpdating={isUpdating}
              label={chartLabel}
              line={line}
              onRead={setReading}
              printPrice={money}
              readAloud={(spot) => `${money(spot.value)}, ${momentOf(spot)}`}
              reading={reading}
              tone={tone}
            />
          </div>
          {/* The gap holds the lowest price, which hangs below its point. */}
          <p className="mt-5 grid h-4 grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-2 text-text-tertiary text-xs tabular-nums">
            <span aria-hidden className="whitespace-nowrap">
              {isWaiting ? null : axisLabelOf(line.first)}
            </span>
            <StockMarketStatus className="text-text-secondary sm:invisible" />
            <span aria-hidden className="whitespace-nowrap text-right">
              {isWaiting ? null : axisLabelOf(line.last)}
            </span>
          </p>
          <Segments
            active={range}
            ariaLabel={t("tokenizedStock.rangeAria")}
            className="mt-3"
            isDense
            onIntent={(next) => prefetchStock(token.symbol, next)}
            onSelect={(next) => {
              setReading(null);
              setRange(next);
            }}
            options={STOCK_RANGES.map((key) => ({
              ariaLabel: t(STOCK_RANGE_NAME_KEYS[key]),
              key,
              label: key === "MAX" ? "Max" : key
            }))}
          />
        </>
      ) : isWaiting ? (
        <div aria-busy="true">
          <Skeleton className="mt-9 h-48 w-full rounded-control sm:h-60" />
          <Skeleton className="mt-5 h-4 w-20 rounded" />
          <Skeleton className="mt-3 h-9 w-full rounded-full" />
          <p className="sr-only">{t("tokenizedStock.chartLoading")}</p>
        </div>
      ) : (
        <div
          className={cn(
            SURFACE_WELL_CLASS,
            "mt-4 flex flex-col items-center gap-1 px-3 py-8 text-center"
          )}
        >
          <ChartBarIcon
            aria-hidden
            className="size-icon-xl text-text-tertiary"
          />
          <Text className="font-medium">{t("stock.browse.chartNoData")}</Text>
          <Caption className="max-w-sm">
            {t("tokenizedStock.chartUnavailable")}
          </Caption>
        </div>
      )}

      <TokenizedStockTradeLinks
        className="mt-4"
        contractAddress={token.contractAddress}
        hasLiquidity={
          detail?.stats?.liquidityUsd != null
            ? detail.stats.liquidityUsd > 0
            : token.tradable !== false
        }
        iconUrl={detail?.iconUrl ?? token.iconUrl}
        isBuyAsked={asked === token.contractAddress.toLowerCase()}
        name={name}
        onBuyAnswered={settle}
        pricePending={price === null && token.pricePending === true}
        priceUsd={price?.value ?? null}
        size="lg"
        symbol={token.symbol}
        transferPaused={detail?.transferPaused ?? token.transferPaused === true}
      />
      {/* Below the buttons: they stand still while the wallet is read. */}
      {children}
    </section>
  );
};

export default StockPriceCard;
