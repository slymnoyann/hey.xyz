import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import type { KeyboardEvent, UIEvent } from "react";
import { useMemo, useState } from "react";
import Skeleton from "@/components/Shared/Skeleton";
import Input from "@/components/Shared/UI/Input";
import { Caption } from "@/components/Shared/UI/Typography";
import { StockChangeLabel } from "@/components/Stock/StockChange";
import StockLogo from "@/components/Stock/StockLogo";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import {
  filterTokenizedStockCatalog,
  formatStockSymbol,
  type TokenizedStockCatalogToken
} from "@/helpers/tokenizedStocks";
import { spokenCompanyName } from "@/helpers/tokenizedStockTrade/portfolioShare";
import { useLocale } from "@/hooks/useLocale";
import { useTokenizedStockPickerCatalog } from "@/hooks/useTokenizedStock";
import type { Locale } from "@/i18n/types";

interface StockListProps {
  onSelect: (token: TokenizedStockCatalogToken) => void;
}

const SKELETON_ROWS = 7;
const INITIAL_VISIBLE_ROWS = 40;
const VISIBLE_ROWS_STEP = 60;

interface StockRowProps {
  /** The row Enter picks while searching. */
  isNext: boolean;
  locale: Locale;
  onSelect: (token: TokenizedStockCatalogToken) => void;
  token: TokenizedStockCatalogToken;
}

const StockRow = ({ isNext, locale, onSelect, token }: StockRowProps) => (
  <li>
    <button
      className={cn(
        "flex h-14 w-full items-center gap-3 rounded-control px-3 text-left transition-[background-color,transform] duration-150 ease-standard hover:bg-surface-hover active:scale-[0.99] motion-reduce:active:scale-100",
        // A keyboard is what Enter needs, and a mouse is the sign of one.
        isNext && "[@media(hover:hover)]:bg-surface-hover",
        FOCUS_RING_CLASS
      )}
      onClick={() => {
        hapticSelection();
        onSelect(token);
      }}
      type="button"
    >
      <StockLogo
        className="size-9 rounded-well ring-1 ring-border-subtle"
        iconUrl={token.iconUrl}
        name={token.name}
        pixels={36}
      />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-sm text-text-primary">
          {spokenCompanyName(token.name)}
        </span>
        <span className="block truncate text-text-secondary text-xs">
          {formatStockSymbol(token.symbol)}
        </span>
      </span>
      {token.price === null ? null : (
        <span className="flex shrink-0 flex-col items-end gap-0.5">
          <span className="font-semibold text-sm text-text-primary tabular-nums">
            {formatStockCurrency(token.price, locale, {
              maximumFractionDigits: 2,
              minimumFractionDigits: 2
            })}
          </span>
          <span className="flex h-4 items-center text-xs leading-none">
            <StockChangeLabel pill value={token.change24h ?? null} />
          </span>
        </span>
      )}
    </button>
  </li>
);

/**
 * Fast catalog-backed search: hydrates synchronously from the full `/stocks`
 * cache or persisted localStorage snapshot and refreshes via `/stocks?fast=1`
 * (skipping the server's 10s upstream Relay/LI.FI price walk).
 */
const StockList = ({ onSelect }: StockListProps) => {
  const { locale, t } = useLocale();
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_ROWS);
  const {
    data: catalog,
    isError,
    isPending
  } = useTokenizedStockPickerCatalog();

  const filteredStocks = useMemo(
    () => filterTokenizedStockCatalog(catalog?.tokens ?? [], search),
    [catalog, search]
  );

  const visibleStocks = useMemo(
    () => filteredStocks.slice(0, visibleCount),
    [filteredStocks, visibleCount]
  );

  const handleListScroll = (event: UIEvent<HTMLDivElement>) => {
    if (visibleCount >= filteredStocks.length) {
      return;
    }

    const { clientHeight, scrollHeight, scrollTop } = event.currentTarget;

    if (scrollHeight - scrollTop - clientHeight < 240) {
      setVisibleCount((count) =>
        Math.min(count + VISIBLE_ROWS_STEP, filteredStocks.length)
      );
    }
  };

  const isSearching = search.trim().length > 0;

  /** Enter takes the first result; the arrows walk from the field into the list. */
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const { key, target } = event;

    if (event.nativeEvent.isComposing) {
      return;
    }

    if (key === "Enter" && target instanceof HTMLInputElement) {
      const [first] = visibleStocks;

      if (isSearching && first) {
        event.preventDefault();
        onSelect(first);
      }

      return;
    }

    if (key !== "ArrowDown" && key !== "ArrowUp") {
      return;
    }

    const stops = [
      ...event.currentTarget.querySelectorAll<HTMLElement>("input, li > button")
    ];
    const next =
      stops.indexOf(target as HTMLElement) + (key === "ArrowDown" ? 1 : -1);

    event.preventDefault();
    stops[Math.max(0, Math.min(next, stops.length - 1))]?.focus();
  };

  const showSkeleton = isPending && !catalog;

  return (
    <div className="flex flex-col" onKeyDown={handleKeyDown}>
      <div className="shrink-0 space-y-2 px-4 pt-4 sm:px-5 sm:pt-5">
        <Input
          autoFocus
          iconLeft={<MagnifyingGlassIcon />}
          onChange={(event) => {
            setSearch(event.target.value);
            setVisibleCount(INITIAL_VISIBLE_ROWS);
          }}
          placeholder={t("home.composer.stockPicker.search")}
          type="search"
          value={search}
        />
        <Caption>{t("home.composer.stockPicker.hint")}</Caption>
      </div>
      <div
        className="mt-3 h-[min(26rem,52dvh)] overflow-y-auto overscroll-contain px-1 pb-2 sm:px-2"
        onScroll={handleListScroll}
      >
        {showSkeleton ? (
          <ul aria-busy="true" className="list-none">
            {Array.from({ length: SKELETON_ROWS }, (_, index) => (
              <li
                className="flex h-14 items-center gap-3 px-3"
                key={`stock-skeleton-${index}`}
              >
                <Skeleton className="size-9 shrink-0 rounded-well" />
                <span className="min-w-0 flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-1/2 rounded" />
                  <Skeleton className="h-3 w-1/4 rounded" />
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1.5">
                  <Skeleton className="h-3.5 w-14 rounded" />
                  <Skeleton className="h-3.5 w-12 rounded-full" />
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        {!showSkeleton && (isError || filteredStocks.length === 0) ? (
          <p className="px-3 py-6 text-center text-sm text-text-secondary">
            {isError
              ? t("home.composer.stockPicker.error")
              : t("home.composer.stockPicker.empty")}
          </p>
        ) : null}
        {!showSkeleton && !isError && visibleStocks.length > 0 ? (
          <ul className="list-none">
            {visibleStocks.map((token, index) => (
              <StockRow
                isNext={isSearching && index === 0}
                key={token.contractAddress}
                locale={locale}
                onSelect={onSelect}
                token={token}
              />
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
};

export default StockList;
