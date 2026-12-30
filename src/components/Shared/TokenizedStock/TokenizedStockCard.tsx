import { ChartBarIcon, ChevronRightIcon } from "@heroicons/react/24/outline";
import { useEffect, useId, useState } from "react";
import { Link } from "react-router";
import Skeleton from "@/components/Shared/Skeleton";
import TokenizedStockTabs from "@/components/Shared/TokenizedStock/TokenizedStockTabs";
import TokenizedStockTradeLinks from "@/components/Shared/TokenizedStock/TokenizedStockTradeLinks";
import {
  STOCK_CARD_CLASS,
  STOCK_CARD_CONTROLS_CLASS
} from "@/components/Shared/TokenizedStock/tokenizedStockCardLayout";
import RollingNumber from "@/components/Shared/UI/RollingNumber";
import Segments from "@/components/Shared/UI/Segments";
import { StockChangeLabel } from "@/components/Stock/StockChange";
import StockLogo from "@/components/Stock/StockLogo";
import StockMarketStatus from "@/components/Stock/StockMarketStatus";
import StockPriceChart from "@/components/Stock/StockPriceChart";
import { STOCK_RANGE_NAME_KEYS } from "@/components/Stock/stockRangeNames";
import useStockMorph from "@/components/Stock/useStockMorph";
import useStockPriceView from "@/components/Stock/useStockPriceView";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import {
  formatStockTimestampMs,
  formatStockUpdatedAt
} from "@/helpers/intl/formatStockDateTime";
import { shouldSkipNetworkPrefetch } from "@/helpers/navigation/prefetchGuards";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { SURFACE_WELL_CLASS } from "@/helpers/surfaceLayers";
import {
  buildStockDetailPath,
  STOCK_DEFAULT_RANGE,
  STOCK_RANGES,
  type StockRange,
  type TokenizedStockCatalogToken
} from "@/helpers/tokenizedStocks";
import { isUsMarketOpen } from "@/helpers/usMarketStatus";
import { useLocale } from "@/hooks/useLocale";
import { usePrefetchTokenizedStock } from "@/hooks/useTokenizedStock";
import { formatTranslation } from "@/i18n/formatTranslation";
import "@/components/Stock/stock.css";

/** The next stocks of a post, fetched while the reader looks at the first. */
const WARM_TABS = 2;

interface TokenizedStockCardProps {
  className?: string;
  /**
   * Identity from the cached catalog: the name, the logo, the price and the
   * buttons are there with the first frame, and only the line waits. More than
   * one stock adds a row to pick from.
   */
  tokens: readonly TokenizedStockCatalogToken[];
}

/**
 * A stock in a post: the top of its own page, small enough for a feed.
 *
 * It speaks the page's language. A finger or the pointer reads any day off the
 * line and the price itself turns back to it, another range or another stock
 * bends the line into the new one, and the head leads to the stock's page. Every
 * state has the same height, so a feed never moves under the reader.
 */
const TokenizedStockCard = ({ className, tokens }: TokenizedStockCardProps) => {
  const { locale, t } = useLocale();
  const id = useId();
  const prefetchStock = usePrefetchTokenizedStock();
  const [picked, setPicked] = useState<string | null>(null);
  const [range, setRange] = useState<StockRange>(STOCK_DEFAULT_RANGE);
  const token =
    tokens.find((item) => item.contractAddress === picked) ?? tokens[0];
  const {
    axisLabelOf,
    changePercent,
    chartLabel,
    detail,
    isError,
    isPeriodNamed,
    isUpdating,
    isWaiting,
    line,
    momentOf,
    money,
    name,
    period,
    price,
    reading,
    refetch,
    setReading,
    symbol,
    tone,
    value
  } = useStockPriceView(token, range);
  const { logoStyle, onPointerDown, onPointerEnter, onPointerLeave, open } =
    useStockMorph(token.symbol, id);
  const updatedAtMs = formatStockTimestampMs(price?.updatedAt ?? null);

  useEffect(() => {
    if (!detail || tokens.length < 2 || shouldSkipNetworkPrefetch()) {
      return;
    }

    return scheduleIdle(() => {
      const next = tokens.indexOf(token) + 1;

      for (const item of tokens.slice(next, next + WARM_TABS)) {
        prefetchStock(item.symbol, range);
      }
    });
  }, [detail, prefetchStock, range, token, tokens]);

  return (
    <section
      aria-label={formatTranslation(t("tokenizedStock.cardAria"), { symbol })}
      className={cn(STOCK_CARD_CLASS, className)}
      // Reading the line is a sideways drag; in a feed that would change tabs.
      data-suppress-home-feed-swipe=""
      onClick={stopEventPropagation}
    >
      {tokens.length > 1 ? (
        <TokenizedStockTabs
          active={token.contractAddress}
          onIntent={(item) => prefetchStock(item.symbol, range)}
          onPick={(item) => {
            setReading(null);
            setPicked(item.contractAddress);
          }}
          panelId={`${id}-panel`}
          tokens={tokens}
        />
      ) : null}

      <div
        {...(tokens.length > 1
          ? { "aria-label": name, id: `${id}-panel`, role: "tabpanel" }
          : null)}
      >
        <div
          className="group/head relative flex h-10 items-center gap-3"
          onPointerDown={onPointerDown}
          onPointerEnter={onPointerEnter}
          onPointerLeave={onPointerLeave}
        >
          <StockLogo
            className="size-10 rounded-control ring-1 ring-border-subtle"
            iconUrl={detail?.iconUrl ?? token.iconUrl}
            isEager
            key={token.contractAddress}
            name={name}
            pixels={40}
            style={logoStyle}
          />
          <div className="min-w-0 flex-1">
            <p className="flex min-w-0 items-center gap-0.5">
              {/* Its hit area is the whole head, price included. */}
              <Link
                className={cn(
                  "truncate rounded font-bold text-base text-text-primary tracking-tight after:absolute after:inset-0 after:content-['']",
                  FOCUS_RING_CLASS
                )}
                onClick={(event) => {
                  hapticSelection();
                  open(event);
                }}
                to={buildStockDetailPath(token.symbol)}
              >
                {name}
              </Link>
              <ChevronRightIcon
                aria-hidden
                className="size-icon-xs shrink-0 text-text-tertiary transition-transform duration-150 ease-standard group-hover/head:translate-x-0.5 motion-reduce:transition-none"
              />
            </p>
            <p className="mt-0.75 flex h-4 min-w-0 items-center gap-1.5 text-text-secondary text-xs">
              <span className="shrink-0 font-medium">{symbol}</span>
              <span
                aria-hidden
                className="@sm/stock:inline hidden text-text-tertiary"
              >
                ·
              </span>
              {/* A phone has no room for it, and half a word helps nobody. */}
              <StockMarketStatus
                className="@sm/stock:inline-flex hidden"
                isCalm
                title={
                  updatedAtMs === null
                    ? undefined
                    : formatTranslation(
                        t(
                          isUsMarketOpen()
                            ? "tokenizedStock.updatedAt"
                            : "tokenizedStock.lastClose"
                        ),
                        { time: formatStockUpdatedAt(updatedAtMs, locale) }
                      )
                }
              />
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end">
            {value === null ? (
              <span className="font-bold text-2xl text-text-tertiary leading-none">
                —
              </span>
            ) : (
              <RollingNumber
                className="font-bold text-2xl text-text-primary leading-none tracking-tight"
                isInstant={reading !== null}
                text={money(value)}
              />
            )}
            <span className="mt-1 flex h-4 items-center gap-1.5 whitespace-nowrap text-xs leading-none">
              {changePercent !== null ? (
                <>
                  {/* Which stretch the change is over; the days themselves only
                      where they fit, since the axis below prints them too. */}
                  <span
                    className={cn(
                      "text-text-secondary tabular-nums",
                      !isPeriodNamed && "@sm/stock:inline hidden"
                    )}
                  >
                    {period}
                  </span>
                  <StockChangeLabel pill value={changePercent} />
                </>
              ) : isWaiting ? (
                <Skeleton className="h-4 w-14 rounded-full" />
              ) : null}
            </span>
          </div>
        </div>

        {line ? (
          <>
            <div className="mt-5">
              <StockPriceChart
                className="h-28"
                cursorLabel={reading ? momentOf(reading) : undefined}
                hasExtremes={false}
                isLive={false}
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
            <p
              aria-hidden
              className="mt-1.5 flex h-4 justify-between text-text-tertiary text-xs tabular-nums"
            >
              {isWaiting ? null : (
                <>
                  <span>{axisLabelOf(line.first)}</span>
                  <span>{axisLabelOf(line.last)}</span>
                </>
              )}
            </p>
          </>
        ) : isWaiting ? (
          <div aria-busy="true">
            <Skeleton className="mt-5 h-28 w-full rounded-control" />
            <div className="mt-1.5 flex h-4 items-center justify-between">
              <Skeleton className="h-3 w-12 rounded" />
              <Skeleton className="h-3 w-12 rounded" />
            </div>
            <p className="sr-only">{t("tokenizedStock.chartLoading")}</p>
          </div>
        ) : (
          <div
            className={cn(
              SURFACE_WELL_CLASS,
              "mt-5 flex h-33.5 flex-col items-center justify-center gap-1.5 px-6 text-center"
            )}
          >
            <ChartBarIcon
              aria-hidden
              className="size-icon-lg text-text-tertiary"
            />
            <p className="text-balance text-sm text-text-secondary">
              {t("stock.browse.chartNoData")}
            </p>
            {isError ? (
              <button
                className={cn(
                  "relative rounded-full font-semibold text-sm text-text-primary underline underline-offset-2 before:absolute before:-inset-3 before:content-['']",
                  FOCUS_RING_CLASS
                )}
                onClick={() => void refetch()}
                type="button"
              >
                {t("common.retry")}
              </button>
            ) : null}
          </div>
        )}

        <div className={STOCK_CARD_CONTROLS_CLASS}>
          <Segments
            active={range}
            ariaLabel={t("tokenizedStock.rangeAria")}
            className="@lg/stock:min-w-0 @lg/stock:flex-1"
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
          <TokenizedStockTradeLinks
            contractAddress={token.contractAddress}
            hasLiquidity={
              detail?.stats?.liquidityUsd != null
                ? detail.stats.liquidityUsd > 0
                : token.tradable !== false
            }
            iconUrl={detail?.iconUrl ?? token.iconUrl}
            key={token.contractAddress}
            name={name}
            pricePending={price === null && token.pricePending === true}
            priceUsd={price?.value ?? null}
            size="card"
            symbol={token.symbol}
            transferPaused={
              detail?.transferPaused ?? token.transferPaused === true
            }
          />
        </div>
      </div>
    </section>
  );
};

export default TokenizedStockCard;
