import { LockClosedIcon, StarIcon } from "@heroicons/react/24/outline";
import { StarIcon as StarIconSolid } from "@heroicons/react/24/solid";
import { type CSSProperties, memo, useState } from "react";
import { Link } from "react-router";
import TokenizedStockTradeLinks from "@/components/Shared/TokenizedStock/TokenizedStockTradeLinks";
import {
  computeSparklineChangePercent,
  StockChangeLabel,
  StockSparkline
} from "@/components/Stock/StockChange";
import StockLogo from "@/components/Stock/StockLogo";
import { useStockRowPnl } from "@/components/Stock/StockPnl";
import type { StockListSort } from "@/components/Stock/stockListSort";
import useStockMorph from "@/components/Stock/useStockMorph";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import {
  buildStockDetailPath,
  formatStockSymbol
} from "@/helpers/tokenizedStocks";
import {
  stockHoldingShareCount,
  stockHoldingValueUsd
} from "@/helpers/tokenizedStockTrade/holdings";
import { spokenCompanyName } from "@/helpers/tokenizedStockTrade/portfolioShare";
import { isRelayTradeEnabled } from "@/helpers/tokenizedStockTrade/relayTradeEnabled";
import type { StockPnlBook } from "@/helpers/tokenizedStockTrade/stockPnl";
import {
  resolveStockTradeAvailability,
  STOCK_TRADE_LOCK_HINT_KEYS
} from "@/helpers/tokenizedStockTrade/tradeAvailability";
import { useLocale } from "@/hooks/useLocale";
import type { StockHoldingRow } from "@/hooks/useStockHoldings";
import { formatTranslation } from "@/i18n/formatTranslation";

const MetaDot = () => (
  <span aria-hidden className="shrink-0 text-text-tertiary">
    ·
  </span>
);

interface StockListRowProps {
  /** This token's trade book, from the list's single PnL read. */
  book: StockPnlBook | undefined;
  holding: StockHoldingRow;
  /** Place in the list, for the order the first rows arrive in. */
  index: number;
  isWatched: boolean;
  onToggleWatch: (contractAddress: string) => void;
  /** The active sort; a held row then prints that figure, not just its value. */
  sort: StockListSort;
  /** What kind of fund it is, for an ETF. */
  tag?: string | null;
}

/**
 * One stock: who it is, how its week went, what it costs and how today is going.
 *
 * The whole row is the link. Rows are for reading, so trading and the star show
 * on hover or keyboard focus and live on the stock's own page on a phone. A
 * tablet has the room but no hover: there the star is simply always shown.
 */
const StockListRow = memo(function StockListRow({
  book,
  holding,
  index,
  isWatched,
  onToggleWatch,
  sort,
  tag = null
}: StockListRowProps) {
  const { locale, t } = useLocale();
  const { contractAddress, iconUrl, name, symbol } = holding.token;
  const { logoStyle, onPointerDown, onPointerEnter, onPointerLeave, open } =
    useStockMorph(symbol);
  const isHeld = holding.balance > 0n;
  const rowPnl = useStockRowPnl(holding, book);
  /**
   * Buy/Sell mount on first hover or focus, not with the row. Every mounted
   * instance scheduled its own idle callback to warm the wallet stack, and the
   * full list mounted hundreds of them for buttons nobody had pointed at.
   */
  const [isEngaged, setIsEngaged] = useState(false);
  const engage = () => {
    if (!isEngaged) {
      setIsEngaged(true);
    }
  };
  const amount = stockHoldingShareCount(holding, holding.multiplier);
  const valueUsd = stockHoldingValueUsd(holding, holding.price);
  const money = (value: number | null) =>
    value === null
      ? "—"
      : formatStockCurrency(value, locale, { maximumFractionDigits: 2 });
  const availability = resolveStockTradeAvailability({
    canQuote: isRelayTradeEnabled(),
    hasPrice: holding.price !== null,
    transferPaused: holding.transferPaused
  });
  /**
   * A priced token that cannot be quoted still needs a reason, and so does a
   * token whose transfers are paused. A missing price is not one: Relay
   * already refused it, and the value column reads "—".
   */
  const lockNote =
    availability === "unavailable" || availability === "transferPaused"
      ? t(STOCK_TRADE_LOCK_HINT_KEYS[availability].short)
      : null;
  const showsPrice = isHeld && sort === "price" && holding.price !== null;
  const showChange = sort === "change" && holding.change24h !== null;
  const weekChange = computeSparklineChangePercent(holding.spark7d);
  // Avoid stacking a second unlabeled percentage underneath position open PnL
  // on held rows, and suppress noisy 0.00% deltas from flat reference series.
  const change =
    isHeld && rowPnl && !showChange
      ? null
      : (holding.change24h ??
        (weekChange !== null && Math.abs(weekChange) >= 0.005
          ? weekChange
          : null));
  const starLabel = isWatched
    ? t("stock.browse.watchlistRemove")
    : t("stock.browse.watchlistAdd");

  return (
    <div
      className={cn(
        // The placeholder height leaves the padding out: it is added on top.
        "group relative flex items-center gap-3 px-4 py-3 transition-colors duration-150 ease-standard [contain-intrinsic-size:auto_2.5rem] [content-visibility:auto] hover:bg-surface-hover active:bg-surface-hover sm:px-5",
        // Skipped content has no logo to fly back to.
        logoStyle && "[content-visibility:visible]",
        // Hairlines start under the name, so the logos read as one column.
        "after:absolute after:right-0 after:bottom-0 after:left-17 after:h-px after:bg-border-subtle last:after:hidden sm:after:left-18",
        index < 15 && "stock-row-in"
      )}
      onFocus={engage}
      onPointerDown={onPointerDown}
      onPointerEnter={() => {
        engage();
        onPointerEnter();
      }}
      onPointerLeave={onPointerLeave}
      style={
        index < 15 ? ({ "--stock-row": index } as CSSProperties) : undefined
      }
    >
      <StockLogo
        className="size-10 rounded-control ring-1 ring-border-subtle"
        iconUrl={iconUrl}
        isEager={index < 8}
        name={name}
        pixels={40}
        style={logoStyle}
      />
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-1">
          {/* Its hit area is the whole row; the buttons sit above it. */}
          <Link
            className={cn(
              "block truncate rounded font-semibold text-sm text-text-primary after:absolute after:inset-0 after:content-['']",
              FOCUS_RING_CLASS
            )}
            onClick={open}
            to={buildStockDetailPath(symbol)}
          >
            {spokenCompanyName(name)}
          </Link>
          <button
            aria-label={starLabel}
            aria-pressed={isWatched}
            className={cn(
              "relative z-local -my-1 hidden size-6 shrink-0 items-center justify-center rounded-full transition-[background-color,color,opacity,transform] duration-150 ease-standard before:absolute before:-inset-2 before:content-[''] hover:bg-fill-control active:scale-90 motion-reduce:active:scale-100 sm:flex",
              isWatched
                ? "text-warning-500"
                : "text-text-tertiary opacity-0 hover:text-text-secondary focus-visible:opacity-100 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100",
              FOCUS_RING_CLASS
            )}
            onClick={(event) => {
              stopEventPropagation(event);
              hapticSelection();
              onToggleWatch(contractAddress);
            }}
            title={starLabel}
            type="button"
          >
            {isWatched ? (
              <StarIconSolid aria-hidden className="action-pop size-icon-xs" />
            ) : (
              <StarIcon aria-hidden className="size-icon-xs" />
            )}
          </button>
        </span>
        <span className="mt-0.5 flex min-w-0 items-center gap-1 overflow-hidden whitespace-nowrap text-text-secondary text-xs">
          {isWatched ? (
            <StarIconSolid
              aria-label={t("stock.browse.tabWatchlist")}
              className="size-icon-2xs shrink-0 text-warning-500 sm:hidden"
              role="img"
            />
          ) : null}
          {/* Beside a holding on a phone, how much of it matters more. */}
          <span className={cn("shrink-0", isHeld && "hidden sm:inline")}>
            {formatStockSymbol(symbol)}
          </span>
          {tag && !isHeld ? (
            <>
              <MetaDot />
              <span className="truncate">{tag}</span>
            </>
          ) : null}
          {showsPrice ? (
            <>
              <MetaDot />
              <span className="min-w-0 truncate tabular-nums">
                {`${t("stock.browse.sortPrice")} ${money(holding.price)}`}
              </span>
            </>
          ) : isHeld ? (
            <>
              <span className="hidden sm:contents">
                <MetaDot />
              </span>
              <span
                className="stock-amount min-w-0 truncate tabular-nums"
                title={formatLocaleNumber(
                  amount,
                  { maximumFractionDigits: 8 },
                  locale
                )}
              >
                {formatTranslation(t("stock.browse.amount"), {
                  amount: formatLocaleNumber(
                    amount,
                    { maximumFractionDigits: 4 },
                    locale
                  )
                })}
              </span>
            </>
          ) : null}
          {holding.collateral > 0n ? (
            <>
              <MetaDot />
              {/* A phone has room for the lock only; the amount matters more. */}
              <span className="inline-flex shrink-0 items-center gap-1">
                <LockClosedIcon aria-hidden className="size-icon-2xs" />
                <span className="sr-only sm:not-sr-only">
                  {t("stockLoan.collateralTag")}
                </span>
              </span>
            </>
          ) : null}
          {holding.pricePending || lockNote ? (
            <>
              <MetaDot />
              <span className="truncate text-text-tertiary">
                {holding.pricePending ? t("stock.pricing") : lockNote}
              </span>
            </>
          ) : null}
        </span>
      </span>

      {/* They open to the left of the line, so nothing right of it ever moves. */}
      {isEngaged ? (
        <TokenizedStockTradeLinks
          className="relative z-local hidden shrink-0 sm:group-hover:flex sm:group-focus-within:flex"
          contractAddress={contractAddress}
          hasLiquidity={
            holding.tradable ||
            (holding.liquidityUsd !== null && holding.liquidityUsd > 0)
          }
          iconUrl={iconUrl}
          name={name}
          pricePending={holding.pricePending}
          priceUsd={holding.price}
          size="compact"
          symbol={symbol}
          transferPaused={holding.transferPaused}
        />
      ) : null}

      <StockSparkline points={holding.spark7d} today={holding.change24h} />

      <span className="w-19 shrink-0 text-right sm:w-34">
        <span
          className={cn(
            "block font-semibold text-sm text-text-primary tabular-nums",
            isHeld && "stock-amount"
          )}
        >
          {money(isHeld ? valueUsd : holding.price)}
        </span>
        {rowPnl && !showChange ? (
          <span className="mt-0.5 block text-xs">{rowPnl.pnl}</span>
        ) : change !== null ? (
          <span className="mt-1 flex justify-end text-xs leading-none">
            <StockChangeLabel pill value={change} />
          </span>
        ) : null}
      </span>
    </div>
  );
});

export default StockListRow;
