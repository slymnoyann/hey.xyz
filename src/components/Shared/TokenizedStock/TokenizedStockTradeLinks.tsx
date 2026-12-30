import { LockClosedIcon } from "@heroicons/react/24/outline";
import { lazy, type MouseEvent, Suspense, useEffect, useState } from "react";
import { preloadWeb3Provider } from "@/components/Common/Providers/DeferredWeb3Provider";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { formatStockSymbol } from "@/helpers/tokenizedStocks";
import { isRelayTradeEnabled } from "@/helpers/tokenizedStockTrade/relayTradeEnabled";
import type { StockTradeSide } from "@/helpers/tokenizedStockTrade/swap";
import {
  resolveStockTradeAvailability,
  STOCK_TRADE_LOCK_HINT_KEYS
} from "@/helpers/tokenizedStockTrade/tradeAvailability";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useAccountStore } from "@/store/persisted/useAccountStore";

/**
 * The in-app trade flow (modal shell, then the signing panel) is split into two
 * dynamic chunks so neither Headless UI's Dialog nor `viem` is pulled in by the
 * feed graph (docs/perf-js.md).
 */
const TokenizedStockTradeDialog = lazy(
  () =>
    import("@/components/Shared/TokenizedStock/Trade/TokenizedStockTradeDialog")
);

/**
 * Compact pair for dense rows (the wallet's balance list), where the default
 * full-width buttons would not fit beside the amount. Both carry their own fill:
 * an outlined chip measured almost no contrast against the row's inset fill and
 * read as stray text next to the buy pill, and grouping them in a shared capsule
 * made sell look like the unselected half of a toggle rather than its own action.
 * A matching min width keeps the two aligned despite the label lengths.
 */
const COMPACT_LAYOUT_CLASS =
  "inline-flex h-8 min-w-11 shrink-0 items-center justify-center rounded-full px-2.5 font-semibold text-sm transition-colors duration-150 ease-standard";

/** The pair where trading is the point of the screen: a full touch target. */
const LARGE_LAYOUT_CLASS =
  "inline-flex min-h-11 flex-1 items-center justify-center gap-1 rounded-full px-4 font-semibold text-sm transition-[background-color,opacity,transform] duration-150 ease-standard active:scale-[0.97] motion-reduce:active:scale-100";

/**
 * The pair in a post's card: a full touch target across the card on a phone, and
 * on a wide one a small pair at the end of the row the ranges begin.
 */
const CARD_LAYOUT_CLASS =
  "inline-flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-full px-4 font-semibold text-sm transition-[background-color,opacity,transform] duration-150 ease-standard active:scale-[0.97] motion-reduce:active:scale-100 @lg/stock:min-h-9 @lg/stock:min-w-18 @lg/stock:flex-none";

const BUY_FILL_CLASS =
  "bg-brand-600 text-white transition-colors duration-150 ease-standard hover:bg-brand-700";
/**
 * A filled pill can never be filled with the surface it sits on, and the two
 * variants sit on opposite surfaces: the card paints `surface-raised`, the
 * wallet's compact row paints `surface-inset`. A single `surface-raised` sell
 * fill therefore vanished completely into the card in light mode, so each
 * variant fills with the surface its own container is not.
 *
 * Dark is the exception: `surface-inset` sinks into the card's near-black plate,
 * so the card variant falls back to `fill-control` there, matching the compact
 * pair.
 */
const SELL_FILL_CLASS =
  "border border-border-default bg-transparent text-text-primary transition-colors duration-150 ease-standard hover:bg-surface-hover";
const SELL_CARD_FILL_CLASS =
  "bg-surface-inset text-text-primary dark:bg-fill-control";
/**
 * A hairline for the card variant's fill. Without one the pill's own edge reads
 * as shorter than the bright buy pill beside it — the boxes are exactly the same
 * height, the soft edge just makes the muted fill look inset.
 *
 * Drawn as a shadow rather than a border: the buy pill is borderless, and a
 * border would leave the pair two pixels out of step. Same hairline idiom as
 * `SEARCH_FIELD_INSET_CLASS`; per theme, because a dark veil is what reads over
 * a light fill and a light veil is what reads over a dark one.
 */
const SELL_CARD_EDGE_CLASS =
  "shadow-[inset_0_0_0_1px_rgb(60_60_67/0.12)] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]";
const BUY_ENABLED_CLASS = "hover:opacity-90";
const SELL_ENABLED_CLASS =
  "transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover";
/**
 * Locked controls swap their hover cue for the disabled one instead of stacking
 * `disabled:*` on top of `hover:*`: both selectors carry the same specificity,
 * so a hovered disabled pill would otherwise brighten back to its enabled fill.
 */
const LOCKED_CONTROL_CLASS = "cursor-not-allowed opacity-40";

interface TokenizedStockTradeLinksProps {
  className?: string;
  contractAddress: string;
  /** False when Base has no indexed liquidity pool for this token yet. */
  hasLiquidity?: boolean;
  /** Catalog artwork, forwarded to the trade sheet's asset chips. */
  iconUrl?: string | null;
  /** Somebody asked for this stock from elsewhere: opens on "Buy" once. */
  isBuyAsked?: boolean;
  /** The company, for the head of the trade sheet. */
  name: string;
  onBuyAnswered?: () => void;
  /**
   * The published per-share price. Without one the buttons render inert: a swap
   * the user cannot value against a published price is worse than no swap, and
   * Coinbase publishing the price later re-enables them by itself. The sheet
   * also reads it, to restate the received shares in dollars.
   */
  priceUsd: number | null;
  /**
   * The catalog walk has not answered this contract yet. A null price without
   * this flag is settled, so the buttons stay disabled and say nothing about a
   * price that will not arrive.
   */
  pricePending?: boolean;
  /** `buy` leaves selling to places that know what is held. */
  sides?: "both" | "buy";
  size: "card" | "compact" | "lg";
  symbol: string;
  /**
   * TRANSFER is paused on the token contract. The buttons stay inert with the
   * reason, since any swap would revert after the user signed it.
   */
  transferPaused?: boolean;
}

/** The sheet and the panel that signs, with the wallet code they need. */
const warmTrade = () => {
  void preloadWeb3Provider();
  void import(
    "@/components/Shared/TokenizedStock/Trade/TokenizedStockTradeDialog"
  );
  void import(
    "@/components/Shared/TokenizedStock/Trade/TokenizedStockTradePanel"
  );
};

/**
 * Primary actions trade the token in-app on Base with the connected owner
 * wallet, and only once the catalog has priced the token. Quoting goes through
 * the Relay API, which routes across venues, versions and hops, so a ticker
 * whose own pool is thin or absent still quotes and nothing here has to resolve
 * a pool first.
 */
const TokenizedStockTradeLinks = ({
  className,
  contractAddress,
  hasLiquidity = true,
  iconUrl,
  isBuyAsked = false,
  name,
  onBuyAnswered,
  pricePending = false,
  priceUsd,
  sides = "both",
  size,
  symbol,
  transferPaused = false
}: TokenizedStockTradeLinksProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  // Stays once opened, closed or not: the sheet needs its side on the way out.
  const [trade, setTrade] = useState<{
    isOpen: boolean;
    side: StockTradeSide;
  } | null>(null);
  const availability = resolveStockTradeAvailability({
    canQuote: isRelayTradeEnabled(),
    hasPrice: priceUsd !== null,
    transferPaused
  });
  const canTrade = availability === "available";
  const lockHint =
    canTrade || (availability === "awaitingPrice" && !pricePending)
      ? null
      : t(STOCK_TRADE_LOCK_HINT_KEYS[availability].long);
  // The in-app flow needs wagmi. Mounting it for the first time on click would
  // rebuild the tree and drop the dialog. Warm the full config as soon as a
  // tradable row exists so the click finds it already mounted.
  //
  // Not for a visitor: the pages are public, and warming here would pull the
  // wallet stack onto a cold landing (docs/perf-js.md). For them it starts with
  // the finger or the pointer on the button.
  const canWarmTrade = canTrade && Boolean(currentAccount?.owner);

  useEffect(() => {
    if (!canWarmTrade) {
      return;
    }

    if (typeof window.requestIdleCallback === "function") {
      const idleHandle = window.requestIdleCallback(warmTrade, {
        timeout: 1200
      });
      return () => window.cancelIdleCallback(idleHandle);
    }

    const timeoutHandle = window.setTimeout(warmTrade, 250);
    return () => window.clearTimeout(timeoutHandle);
  }, [canWarmTrade]);

  // Answered even where nothing can be traded: the buttons say why, and the
  // sheet must not open by itself on some later visit.
  useEffect(() => {
    if (!isBuyAsked) {
      return;
    }

    onBuyAnswered?.();

    if (canTrade) {
      setTrade({ isOpen: true, side: "buy" });
    }
  }, [canTrade, isBuyAsked, onBuyAnswered]);

  const displaySymbol = formatStockSymbol(symbol);
  const isCompact = size === "compact";
  const isCard = size === "card";
  // The row and the card already say which stock; the page's own pair does too,
  // but it is the page's main action and stands on its own.
  const hasShortLabels = isCompact || isCard;
  const layoutClass = isCompact
    ? COMPACT_LAYOUT_CLASS
    : isCard
      ? CARD_LAYOUT_CLASS
      : LARGE_LAYOUT_CLASS;
  const buyClass = cn(
    layoutClass,
    BUY_FILL_CLASS,
    canTrade ? BUY_ENABLED_CLASS : LOCKED_CONTROL_CLASS
  );
  const sellClass = cn(
    layoutClass,
    isCompact
      ? SELL_FILL_CLASS
      : `${SELL_CARD_FILL_CLASS} ${SELL_CARD_EDGE_CLASS}`,
    canTrade ? SELL_ENABLED_CLASS : LOCKED_CONTROL_CLASS
  );
  const buyLabel = hasShortLabels
    ? t("tokenizedStock.trade.buyTab")
    : formatTranslation(t("tokenizedStock.buy"), { symbol: displaySymbol });
  const rawSell = t("tokenizedStock.sell");
  const sellLabel = hasShortLabels
    ? t("tokenizedStock.trade.sellTab")
    : rawSell.includes("{symbol}")
      ? formatTranslation(rawSell, { symbol: displaySymbol })
      : `${rawSell} ${displaySymbol}`;

  const handleOpenTrade =
    (side: StockTradeSide) => (event: MouseEvent<HTMLButtonElement>) => {
      stopEventPropagation(event);
      hapticSelection();

      setTrade({ isOpen: true, side });
    };

  // In a card the reason takes the buttons' own place: two dead buttons with a
  // line under them made it taller than its neighbours, and said less.
  if (isCard && availability !== "available") {
    const reason = STOCK_TRADE_LOCK_HINT_KEYS[availability];

    return (
      <p
        className={cn(
          "flex @lg/stock:min-h-9 min-h-11 items-center justify-center gap-1.5 rounded-full bg-surface-inset px-4 font-medium text-sm text-text-secondary",
          className
        )}
        title={t(reason.long)}
      >
        <LockClosedIcon aria-hidden className="size-icon-xs shrink-0" />
        {t(reason.short)}
      </p>
    );
  }

  return (
    <div
      className={cn(
        isCompact ? "flex items-center justify-end" : "space-y-2",
        className
      )}
    >
      <div
        className={cn(
          "flex items-center",
          isCompact ? "gap-1 sm:gap-1.5" : "gap-2"
        )}
      >
        <button
          aria-label={formatTranslation(t("tokenizedStock.trade.buyAria"), {
            symbol: displaySymbol
          })}
          className={cn(FOCUS_RING_CLASS, buyClass)}
          disabled={!canTrade}
          onClick={handleOpenTrade("buy")}
          onPointerDown={warmTrade}
          onPointerEnter={warmTrade}
          title={isCompact ? (lockHint ?? undefined) : undefined}
          type="button"
        >
          {buyLabel}
        </button>
        {sides === "both" ? (
          <button
            aria-label={formatTranslation(t("tokenizedStock.trade.sellAria"), {
              symbol: displaySymbol
            })}
            className={cn(FOCUS_RING_CLASS, sellClass)}
            disabled={!canTrade}
            onClick={handleOpenTrade("sell")}
            onPointerDown={warmTrade}
            onPointerEnter={warmTrade}
            title={isCompact ? (lockHint ?? undefined) : undefined}
            type="button"
          >
            {sellLabel}
          </button>
        ) : null}
      </div>

      {!isCompact && lockHint ? (
        <p className="flex items-start gap-1.5 text-text-tertiary text-xs">
          <LockClosedIcon
            aria-hidden
            className="mt-0.5 size-icon-xs shrink-0"
          />
          <span>{lockHint}</span>
        </p>
      ) : null}

      {trade ? (
        <Suspense fallback={null}>
          <TokenizedStockTradeDialog
            contractAddress={contractAddress}
            hasLiquidity={hasLiquidity}
            iconUrl={iconUrl}
            initialSide={trade.side}
            name={name}
            onClose={() => setTrade({ ...trade, isOpen: false })}
            open={trade.isOpen}
            priceUsd={priceUsd}
            symbol={symbol}
          />
        </Suspense>
      ) : null}
    </div>
  );
};

export default TokenizedStockTradeLinks;
