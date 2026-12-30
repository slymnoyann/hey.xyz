import { type MouseEvent, useCallback } from "react";
import { flushSync } from "react-dom";
import { useNavigate } from "react-router";
import { create } from "zustand";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { navigateBackWithHistoryFallback } from "@/helpers/navigation/navigateBackFromPostDetailOverlay";
import { shouldUseViewTransition } from "@/helpers/navigation/sharedElementMorph";
import safeStartViewTransition from "@/helpers/safeStartViewTransition";
import {
  buildStockDetailPath,
  STOCK_DEFAULT_RANGE
} from "@/helpers/tokenizedStocks";
import useDeferredHoverPrefetch from "@/hooks/useDeferredHoverPrefetch";
import { usePrefetchTokenizedStock } from "@/hooks/useTokenizedStock";

/** The logo that travels between a list and the stock's own page. */
export const STOCK_LOGO_TRANSITION = "stock-logo";
const PAGE_LOGO = "[data-stock-page-logo]";

/** The new page may be a few milliseconds behind the route itself. */
const DRAWN_WAIT_MS = 250;

const opensElsewhere = (event: MouseEvent): boolean =>
  event.button !== 0 ||
  event.metaKey ||
  event.ctrlKey ||
  event.shiftKey ||
  event.altKey;

const bareSymbol = (symbol: string): string =>
  symbol.replace(/^\$/, "").toLowerCase();

/**
 * The stock last opened and the one logo it was opened from: a list's row goes
 * by its symbol, a card elsewhere by an id of its own, since a feed can hold the
 * same stock twice and two elements with one name cancel the whole transition.
 */
const useMorphStore = create<{ source: string | null; symbol: string | null }>(
  () => ({ source: null, symbol: null })
);

/** Called by the stock's page, so going back finds the right row. */
export const rememberOpenStock = (symbol: string): void => {
  const next = bareSymbol(symbol);

  if (useMorphStore.getState().symbol !== next) {
    useMorphStore.setState({ source: next, symbol: next });
  }
};

/** React Router numbers its history entries and names all but the first. */
interface HistoryEntry {
  idx?: number;
  key?: string;
}

/**
 * Where the list was left when a stock was opened from it: which entry of the
 * browser's history it is, and how far down it was scrolled.
 */
const leftList: { entry: HistoryEntry | null; scrollTop: number } = {
  entry: null,
  scrollTop: 0
};

const historyEntry = (): HistoryEntry => {
  const { idx, key } = (window.history.state ?? {}) as HistoryEntry;

  return { idx, key };
};

/** True for the very list a stock was opened from, not for a new visit to it. */
export const isListReturn = (): boolean => {
  const { idx, key } = historyEntry();

  return (
    idx !== undefined &&
    idx === leftList.entry?.idx &&
    key === leftList.entry.key
  );
};

/**
 * Resolves once `selector` is on the page. The browser holds the old picture
 * meanwhile, so this gives up quickly and settles for a plain fade.
 */
const drawn = async (selector: string): Promise<void> => {
  const deadline = performance.now() + DRAWN_WAIT_MS;

  while (!document.querySelector(selector) && performance.now() < deadline) {
    await new Promise((resolve) => window.setTimeout(resolve, 8));
  }
};

/**
 * Back to where the stock was opened: the list as it was left, or the post or
 * page that named it. The header's button used to open the list anew, at its
 * top, wherever the reader had come from. Only a page landed on leads there now.
 */
export const useStockBack = (): (() => void) => {
  const navigate = useNavigate();
  const columnRef = useOptionalMainColumnScrollRef();

  return useCallback(() => {
    const { idx } = historyEntry();
    const left = leftList.entry?.idx;

    if (!idx) {
      safeStartViewTransition(() => navigate("/stock"));
      return;
    }

    if (left === undefined || idx !== left + 1) {
      navigateBackWithHistoryFallback(navigate, "/stock");
      return;
    }

    safeStartViewTransition(async () => {
      navigate(-1);
      await drawn("[data-stock-list]");

      // Before the browser takes its picture: the logo flies to where its row
      // will be, not to where it was before the page was scrolled back.
      if (columnRef?.current) {
        columnRef.current.scrollTop = leftList.scrollTop;
      }
    });
  }, [columnRef, navigate]);
};

/**
 * Opening a stock from wherever it is named. The chart is asked for as soon as
 * the pointer rests on the row or a finger presses it, and on a desktop the logo
 * travels to its place on the page. `cardId` is for a card outside the list.
 */
const useStockMorph = (symbol: string, cardId?: string) => {
  const navigate = useNavigate();
  const columnRef = useOptionalMainColumnScrollRef();
  const prefetchStock = usePrefetchTokenizedStock();
  const source = cardId ?? bareSymbol(symbol);
  const isSource = useMorphStore((state) => state.source === source);
  const warm = useCallback(
    () => prefetchStock(symbol, STOCK_DEFAULT_RANGE),
    [prefetchStock, symbol]
  );
  const { handlePointerDown, handlePointerEnter, handlePointerLeave } =
    useDeferredHoverPrefetch(warm);

  return {
    logoStyle: isSource
      ? { viewTransitionName: STOCK_LOGO_TRANSITION }
      : undefined,
    onPointerDown: handlePointerDown,
    onPointerEnter: handlePointerEnter,
    onPointerLeave: handlePointerLeave,
    open: (event: MouseEvent<HTMLAnchorElement>) => {
      if (opensElsewhere(event)) {
        return;
      }

      if (!cardId) {
        leftList.entry = historyEntry();
        leftList.scrollTop = columnRef?.current?.scrollTop ?? window.scrollY;
      }

      if (!shouldUseViewTransition()) {
        return;
      }

      event.preventDefault();
      // On another stock's page, that page's own logo already has the name.
      const isNameTaken = Boolean(document.querySelector(PAGE_LOGO));
      flushSync(() =>
        useMorphStore.setState({
          source: isNameTaken ? null : source,
          symbol: bareSymbol(symbol)
        })
      );
      safeStartViewTransition(() => {
        navigate(buildStockDetailPath(symbol), { flushSync: true });
        // The browser waits for what the callback returns.
        return drawn(PAGE_LOGO);
      });
    }
  };
};

export default useStockMorph;
