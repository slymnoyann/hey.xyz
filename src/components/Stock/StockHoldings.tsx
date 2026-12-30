import {
  LockClosedIcon,
  MagnifyingGlassIcon,
  StarIcon
} from "@heroicons/react/24/outline";
import {
  startTransition,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState
} from "react";
import Skeleton from "@/components/Shared/Skeleton";
import StockLoanCard from "@/components/Stock/Loan/StockLoanCard";
import StockIntroCard from "@/components/Stock/StockIntroCard";
import StockListRow from "@/components/Stock/StockListRow";
import StockListToolbar, {
  StockFilterChips,
  WATCHLIST_FILTER
} from "@/components/Stock/StockListToolbar";
import StockMoversRail, {
  StockMoversRailSkeleton
} from "@/components/Stock/StockMoversRail";
import { useStockPnlBooks } from "@/components/Stock/StockPnl";
import StockPortfolioSlot, {
  StockPortfolioSkeleton
} from "@/components/Stock/StockPortfolioSlot";
import StockWatchSuggestions from "@/components/Stock/StockWatchSuggestions";
import {
  hasSortFigure,
  STOCK_LIST_SORTS,
  type StockListSort,
  sortRows
} from "@/components/Stock/stockListSort";
import { isListReturn } from "@/components/Stock/useStockMorph";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { loadStockPortfolio } from "@/helpers/loadStockPortfolio";
import { loadStockWhatIf } from "@/helpers/loadStockWhatIf";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { AAVE_STOCKS_RESERVE_TOKENS } from "@/helpers/stockLoan/market";
import {
  recallStockLoanTerms,
  recallStockOutline
} from "@/helpers/stockWalletMemory";
import {
  FIRST_WHAT_IF_SYMBOL,
  WHAT_IF_DEFAULT_PERIOD
} from "@/helpers/stockWhatIf";
import {
  SURFACE_CARD_CLASS,
  SURFACE_INSET_CLASS
} from "@/helpers/surfaceLayers";
import {
  getStockEtfMeta,
  type StockEtfCategory,
  type StockEtfFilter,
  type StockEtfMeta
} from "@/helpers/tokenizedStockEtf";
import {
  getStockSector,
  type StockSector
} from "@/helpers/tokenizedStockSector";
import { reverseKnownRows } from "@/helpers/tokenizedStockTrade/holdings";
import useHiddenStockAmounts from "@/hooks/useHiddenStockAmounts";
import useLoadMoreOnIntersect from "@/hooks/useLoadMoreOnIntersect";
import { useLocale } from "@/hooks/useLocale";
import useStockHoldings, {
  type StockHoldingRow
} from "@/hooks/useStockHoldings";
import { useStockLoanMarket } from "@/hooks/useStockLoan";
import {
  usePrefetchTokenizedStock,
  useTokenizedStockCatalog
} from "@/hooks/useTokenizedStock";
import type { TranslationKey } from "@/i18n/createTranslator";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useStockWatchlistStore } from "@/store/persisted/useStockWatchlistStore";
import "@/components/Stock/stock.css";

/**
 * Rows drawn up front, then per step as the reader nears the end. Mounting all
 * 500+ rows at once was the page's longest task on a phone; the first screenful
 * only ever shows a dozen.
 */
const ROW_RENDER_INITIAL = 40;
const ROW_RENDER_STEP = 60;

const LIST_CLASS = cn(SURFACE_CARD_CLASS, "overflow-hidden");

const ETF_CATEGORY_LABEL_KEYS: Record<StockEtfCategory, TranslationKey> = {
  commodities: "stock.browse.etfCategoryCommodities",
  crypto: "stock.browse.etfCategoryCrypto",
  equities: "stock.browse.etfCategoryEquities",
  treasuries: "stock.browse.etfCategoryTreasuries"
};

const ETF_CATEGORIES = [
  "equities",
  "commodities",
  "treasuries",
  "crypto"
] as const satisfies readonly StockEtfCategory[];

const SECTORS = [
  { key: "ai", labelKey: "stock.browse.sectorAi" },
  { key: "tech", labelKey: "stock.browse.sectorTech" },
  { key: "cryptoStocks", labelKey: "stock.browse.sectorCrypto" },
  { key: "finance", labelKey: "stock.browse.sectorFinance" },
  { key: "healthcare", labelKey: "stock.browse.sectorHealthcare" },
  { key: "energy", labelKey: "stock.browse.sectorEnergy" }
] as const satisfies readonly {
  key: StockSector;
  labelKey: TranslationKey;
}[];

/** What the list shows. One choice, so there is one row of filters, not three. */
type StockListView =
  | "all"
  | "collateral"
  | "etfs"
  | "positions"
  | "tradable"
  | typeof WATCHLIST_FILTER
  | `sector:${StockSector}`;

/** Rows drawn grey while the market itself is on its way. */
const PENDING_ROWS = 8;

/** Below this many, a watchlist still suggests what to add. */
const WATCHLIST_STARTED = 4;

interface ListState {
  etfCategory: StockEtfFilter;
  isReversed: boolean;
  limit: number;
  query: string;
  sort: StockListSort | null;
  view: StockListView | null;
}

const FRESH_LIST: ListState = {
  etfCategory: "all",
  isReversed: false,
  limit: ROW_RENDER_INITIAL,
  query: "",
  sort: null,
  view: null
};

/** The list as it was last seen, for the way back from a stock's page. */
let lastList = FRESH_LIST;

const contractKey = (row: StockHoldingRow): string =>
  row.token.contractAddress.toLowerCase();

const RowsSkeleton = ({ count }: { count: number }) =>
  Array.from({ length: count }, (_, index) => (
    <div
      className="flex items-center gap-3 border-border-subtle border-b px-4 py-3 last:border-b-0 sm:px-5"
      key={index}
    >
      <Skeleton className="size-10 shrink-0 rounded-control" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <Skeleton className="h-4 w-32 max-w-[80%] rounded" />
        <Skeleton className="h-3 w-14 rounded" />
      </div>
      <Skeleton className="h-6.5 w-16 shrink-0 rounded" />
      <div className="flex w-19 shrink-0 flex-col items-end space-y-1.5 sm:w-34">
        <Skeleton className="h-4 w-16 rounded" />
        <Skeleton className="h-4 w-12 rounded-full" />
      </div>
    </div>
  ));

/** One line that says what went wrong, with the way to try again. */
const LoadFailure = ({
  message,
  onRetry
}: {
  message: string;
  onRetry: () => void;
}) => {
  const { t } = useLocale();

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 rounded-control px-4 py-3 text-sm",
        SURFACE_INSET_CLASS
      )}
      role="alert"
    >
      <span className="text-text-secondary">{message}</span>
      <button
        className={cn(
          "rounded-full bg-surface-raised px-3 py-1 font-medium text-text-primary text-xs transition-colors duration-150 ease-standard hover:bg-fill-control",
          FOCUS_RING_CLASS
        )}
        onClick={onRetry}
        type="button"
      >
        {t("common.retry")}
      </button>
    </div>
  );
};

interface StockHoldingsProps {
  owner: string | null | undefined;
}

/**
 * Every tokenized stock on Base. A holder opens on their portfolio, anyone else
 * on something to try; below it the list, searched, filtered and sorted from
 * two rows of controls. Renders its own loading, empty, and error states.
 */
const StockHoldings = ({ owner }: StockHoldingsProps) => {
  const { locale, t } = useLocale();
  const {
    balancesError,
    balancesPending,
    collateralError,
    data,
    isError,
    isLoading,
    refetchBalances,
    refetchCatalog
  } = useStockHoldings(owner);
  // The same query the rows are joined from, for what they leave out.
  const { data: catalog } = useTokenizedStockCatalog();
  const { contracts: watchlist, toggleContract } = useStockWatchlistStore();
  useHiddenStockAmounts();
  // What the wallet looked like last time: the page opens in that shape.
  const outline = useMemo(() => recallStockOutline(owner), [owner]);
  const prefetchStock = usePrefetchTokenizedStock();

  // Back from a stock's page, everything is as it was left.
  const [initial] = useState(() => (isListReturn() ? lastList : FRESH_LIST));
  const [query, setQuery] = useState(initial.query);
  // The field updates on every keystroke; the filtered list follows a beat
  // behind, so typing never waits on re-rendering hundreds of rows.
  const deferredQuery = useDeferredValue(query);
  const books = useStockPnlBooks();
  const [{ isReversed, key: chosenSort }, setSortState] = useState<{
    isReversed: boolean;
    key: StockListSort | null;
  }>({ isReversed: initial.isReversed, key: initial.sort });
  const [chosenView, setChosenView] = useState<StockListView | null>(
    initial.view
  );
  const [etfCategory, setEtfCategory] = useState<StockEtfFilter>(
    initial.etfCategory
  );

  const handleToggleWatch = useCallback(
    (contractAddress: string) => {
      toggleContract(contractAddress);
    },
    [toggleContract]
  );

  const allRows = data ?? [];
  const positions = useMemo(
    () => allRows.filter((row) => row.balance > 0n),
    [allRows]
  );
  const etfMetaByContract = useMemo(() => {
    const map = new Map<string, StockEtfMeta>();
    for (const row of allRows) {
      const meta = getStockEtfMeta(row.token);
      if (meta) {
        map.set(contractKey(row), meta);
      }
    }
    return map;
  }, [allRows]);
  const sectorByContract = useMemo(() => {
    const map = new Map<string, StockSector>();
    for (const row of allRows) {
      const sector = getStockSector(row.token);
      if (sector) {
        map.set(contractKey(row), sector);
      }
    }
    return map;
  }, [allRows]);
  const watchlistSet = useMemo(() => new Set(watchlist), [watchlist]);

  /** Until the wallet is read, a holder is whoever was one last time. */
  const isUnsettled = isLoading || balancesPending;
  const positionCount = isUnsettled ? (outline?.count ?? 0) : positions.length;
  const hasPositions = positionCount > 0;
  /** Positions first for a holder; everyone else starts on the whole list. */
  const view: StockListView =
    chosenView === "positions" && !hasPositions
      ? "all"
      : (chosenView ?? (hasPositions ? "positions" : "all"));

  // What the page opens on comes beside the catalog and the balances rather
  // than after them: one by one, the first figure was half a second later.
  const wasHolder = Boolean(outline?.count);
  useEffect(() => {
    if (wasHolder) {
      void loadStockPortfolio();
    } else {
      void loadStockWhatIf();
      prefetchStock(FIRST_WHAT_IF_SYMBOL, WHAT_IF_DEFAULT_PERIOD);
    }
  }, [prefetchStock, wasHolder]);

  // The change sort only appears once the server holds a day of snapshots.
  const hasDayChange = useMemo(
    () => isLoading || allRows.some((row) => row.change24h !== null),
    [allRows, isLoading]
  );
  const hasLiquidity = useMemo(
    () => isLoading || allRows.some((row) => row.liquidityUsd !== null),
    [allRows, isLoading]
  );
  const hasPnlBooks = Boolean(books && Object.keys(books).length > 0);
  // "Value" ranks what the reader holds, so without a position it would only
  // be the alphabet under another name.
  const isSortOffered = (option: StockListSort): boolean =>
    (option !== "value" || hasPositions) &&
    (option !== "pnl" || (hasPositions && hasPnlBooks)) &&
    (option !== "change" || hasDayChange) &&
    (option !== "liquidity" || hasLiquidity);
  const naturalSort: StockListSort =
    view === "tradable" || view === "etfs" || !hasPositions
      ? "liquidity"
      : "value";
  const sort = chosenSort ?? naturalSort;
  const activeSort: StockListSort = isSortOffered(sort)
    ? sort
    : hasPositions
      ? "value"
      : "name";

  const visibleRows = useMemo(() => {
    const inView = (row: StockHoldingRow): boolean => {
      const key = contractKey(row);

      switch (view) {
        case "all":
          return true;
        case "collateral":
          return AAVE_STOCKS_RESERVE_TOKENS.includes(key);
        case "etfs": {
          const meta = etfMetaByContract.get(key);
          return Boolean(
            meta && (etfCategory === "all" || meta.category === etfCategory)
          );
        }
        case "positions":
          return row.balance > 0n;
        case "tradable":
          return row.tradable;
        case WATCHLIST_FILTER:
          return watchlistSet.has(key);
        default:
          return `sector:${sectorByContract.get(key)}` === view;
      }
    };
    const needle = deferredQuery.trim().toLowerCase();
    const matches = (row: StockHoldingRow): boolean => {
      const meta = etfMetaByContract.get(contractKey(row));

      return [
        row.token.name,
        row.token.symbol,
        meta?.shortLabel ?? "",
        meta ? t(ETF_CATEGORY_LABEL_KEYS[meta.category]) : ""
      ].some((text) => text.toLowerCase().includes(needle));
    };
    const rows = allRows.filter(
      (row) => inView(row) && (!needle || matches(row))
    );
    const natural = sortRows(rows, activeSort, locale, books);
    const sorted = isReversed
      ? reverseKnownRows(natural, (row) =>
          hasSortFigure(row, activeSort, books)
        )
      : natural;

    if (view !== "etfs" || chosenSort !== null) {
      return sorted;
    }

    // The liquid iShares funds first, each group still in its own order.
    const featured = (row: StockHoldingRow) =>
      etfMetaByContract.get(contractKey(row))?.isFeaturedIshares ? 1 : 0;

    return sorted.toSorted((left, right) => featured(right) - featured(left));
  }, [
    activeSort,
    allRows,
    books,
    chosenSort,
    deferredQuery,
    etfCategory,
    etfMetaByContract,
    isReversed,
    locale,
    sectorByContract,
    t,
    view,
    watchlistSet
  ]);

  /** A new view or order is a new list: its rows arrive again from the top. */
  const viewKey = `${view}|${etfCategory}|${activeSort}|${isReversed}`;
  /** How many of `visibleRows` are mounted. */
  const listKey = `${viewKey}|${deferredQuery}`;
  const [renderState, setRenderState] = useState({
    key: listKey,
    limit: initial.limit
  });
  const renderLimit =
    renderState.key === listKey ? renderState.limit : ROW_RENDER_INITIAL;
  const hasMoreRows = visibleRows.length > renderLimit;
  const loadMoreRef = useLoadMoreOnIntersect(
    () =>
      setRenderState({ key: listKey, limit: renderLimit + ROW_RENDER_STEP }),
    { disabled: !hasMoreRows, rootMargin: "1200px" }
  );

  useEffect(() => {
    lastList = {
      etfCategory,
      isReversed,
      limit: renderLimit,
      query,
      sort: chosenSort,
      view: chosenView
    };
  }, [chosenSort, chosenView, etfCategory, isReversed, query, renderLimit]);

  // The next page here is almost always a stock's: its code is ready by then.
  useEffect(
    () =>
      scheduleIdle(() => void import("@/components/Stock/StockDetail"), {
        delayMs: 600
      }),
    []
  );

  // The terms of a loan come after what the page is for; someone who was offered
  // one here before sees them right away.
  const [isLoanAwake, setIsLoanAwake] = useState(
    () => recallStockLoanTerms().canBorrow || Boolean(outline?.hasLoan)
  );
  useEffect(
    () => scheduleIdle(() => setIsLoanAwake(true), { delayMs: 400 }),
    []
  );
  const { data: loanMarket, isPending: isLoanPending } =
    useStockLoanMarket(isLoanAwake);

  const holdingsTitle = t("stock.holdings");
  if (isError) {
    return (
      <section aria-label={holdingsTitle}>
        <LoadFailure message={t("stock.error")} onRetry={refetchCatalog} />
      </section>
    );
  }

  if (!isLoading && allRows.length === 0) {
    return (
      <p className="px-1 py-3 text-sm text-text-secondary">
        {t("stock.empty")}
      </p>
    );
  }

  const countOf = (matches: (row: StockHoldingRow) => boolean): number =>
    allRows.reduce((count, row) => count + (matches(row) ? 1 : 0), 0);
  const viewOptions = [
    ...(hasPositions
      ? [
          {
            count: positionCount,
            key: "positions",
            label: t("stock.browse.tabPositions")
          }
        ]
      : []),
    { key: "all", label: t("stock.browse.tabAll") },
    {
      count: countOf((row) => watchlistSet.has(contractKey(row))),
      key: WATCHLIST_FILTER,
      label: t("stock.browse.tabWatchlist")
    },
    ...(loanMarket?.isRegionAllowed || view === "collateral"
      ? [
          {
            icon: (
              <LockClosedIcon aria-hidden className="size-icon-2xs shrink-0" />
            ),
            key: "collateral",
            label: t("stockLoan.filter")
          }
        ]
      : []),
    { key: "tradable", label: t("stock.browse.tabTradable") },
    { key: "etfs", label: t("stock.browse.tabEtfs") },
    ...SECTORS.filter(
      ({ key }) =>
        isLoading ||
        allRows.some((row) => sectorByContract.get(contractKey(row)) === key)
    ).map(({ key, labelKey }) => ({
      key: `sector:${key}`,
      label: t(labelKey)
    }))
  ];
  const etfOptions = [
    { key: "all", label: t("stock.browse.etfCategoryAll") },
    ...ETF_CATEGORIES.map((key) => ({
      count: countOf(
        (row) => etfMetaByContract.get(contractKey(row))?.category === key
      ),
      key,
      label: t(ETF_CATEGORY_LABEL_KEYS[key])
    })).filter(({ count }) => count > 0)
  ];

  const isSearching = deferredQuery.trim().length > 0;
  const emptyMessage = isSearching
    ? t("shared.search.noMatchingResults")
    : view === WATCHLIST_FILTER
      ? t("stock.browse.watchlistEmpty")
      : view === "etfs"
        ? t("stock.browse.etfEmpty")
        : view === "tradable"
          ? t("stock.browse.tradableEmpty")
          : t("stock.empty");
  /** Under a holder's portfolio, and after what a newcomer came to see. */
  const loanCard = (
    <StockLoanCard
      holdings={allRows}
      isHolder={hasPositions}
      isMarketPending={isLoanPending}
      isPending={isUnsettled}
      market={loanMarket}
      owner={owner}
    />
  );
  const EmptyIcon =
    view === WATCHLIST_FILTER && !isSearching ? StarIcon : MagnifyingGlassIcon;

  return (
    <section
      aria-busy={isLoading}
      aria-label={
        isLoading
          ? holdingsTitle
          : formatTranslation(t("stock.holdingsListed"), {
              count: formatLocaleNumber(allRows.length, {}, locale)
            })
      }
      className="space-y-4"
    >
      {isUnsettled && hasPositions ? (
        <StockPortfolioSkeleton hasLoan={outline?.hasLoan} />
      ) : isUnsettled ? (
        <StockIntroCard
          isPending
          isVisitor={!owner || outline === null}
          tokens={[]}
        />
      ) : balancesError ? (
        <LoadFailure message={t("stock.error")} onRetry={refetchBalances} />
      ) : hasPositions ? (
        <StockPortfolioSlot hasLoan={outline?.hasLoan} holdings={allRows} />
      ) : (
        <StockIntroCard isVisitor={!owner} tokens={catalog?.tokens ?? []} />
      )}
      {collateralError && !balancesPending ? (
        <LoadFailure
          message={t("stockLoan.readError")}
          onRetry={refetchBalances}
        />
      ) : null}
      {hasPositions ? loanCard : null}
      {isLoading ? (
        <StockMoversRailSkeleton />
      ) : (
        <StockMoversRail tokens={catalog?.tokens ?? []} />
      )}
      {hasPositions ? null : loanCard}
      <div className="space-y-2.5 pt-1">
        <StockListToolbar
          active={activeSort}
          isReversed={isReversed}
          onQueryChange={setQuery}
          onSelect={(key, reversed) =>
            startTransition(() => setSortState({ isReversed: reversed, key }))
          }
          options={STOCK_LIST_SORTS.filter(isSortOffered)}
          query={query}
        />
        <StockFilterChips
          active={view}
          ariaLabel={t("stock.browse.tabsAria")}
          onSelect={(key) =>
            // A switch to all 500+ stocks is a heavy render: keep the chips
            // responsive while it happens.
            startTransition(() => {
              setChosenView(key as StockListView);
              setEtfCategory("all");
              // Each list opens on its own default order.
              setSortState({ isReversed: false, key: null });
            })
          }
          options={viewOptions}
        />
        {view === "etfs" && etfOptions.length > 2 ? (
          <StockFilterChips
            active={etfCategory}
            ariaLabel={t("stock.browse.etfCategoryAria")}
            onSelect={(key) =>
              startTransition(() => setEtfCategory(key as StockEtfFilter))
            }
            options={etfOptions}
          />
        ) : null}
        <div
          className={cn(LIST_CLASS, "stock-list")}
          data-searching={isSearching || undefined}
          data-stock-list
          key={viewKey}
        >
          {isLoading || (isUnsettled && view === "positions") ? (
            <>
              <p className="sr-only">{t("stock.pending")}</p>
              <RowsSkeleton
                count={
                  view === "positions"
                    ? Math.min(positionCount, PENDING_ROWS)
                    : PENDING_ROWS
                }
              />
            </>
          ) : visibleRows.length === 0 ? (
            <div className="motion-fade-in flex flex-col items-center gap-3 px-6 py-12 text-center">
              <span
                aria-hidden
                className="flex size-12 items-center justify-center rounded-full bg-surface-inset text-text-tertiary"
              >
                <EmptyIcon className="size-icon-xl" />
              </span>
              <p className="max-w-xs text-balance text-sm text-text-secondary">
                {emptyMessage}
              </p>
            </div>
          ) : (
            visibleRows.slice(0, renderLimit).map((holding, index) => {
              const key = contractKey(holding);
              const etfMeta = etfMetaByContract.get(key);

              return (
                <StockListRow
                  book={books?.[key]}
                  holding={holding}
                  index={index}
                  isWatched={watchlistSet.has(key)}
                  key={holding.token.contractAddress}
                  onToggleWatch={handleToggleWatch}
                  sort={activeSort}
                  tag={
                    etfMeta
                      ? etfMeta.shortLabel ||
                        t(ETF_CATEGORY_LABEL_KEYS[etfMeta.category])
                      : null
                  }
                />
              );
            })
          )}
        </div>
        {view === WATCHLIST_FILTER &&
        !isLoading &&
        !isSearching &&
        visibleRows.length < WATCHLIST_STARTED ? (
          <StockWatchSuggestions
            onAdd={handleToggleWatch}
            tokens={catalog?.tokens ?? []}
            watched={watchlistSet}
          />
        ) : null}
        {hasMoreRows ? (
          <div aria-hidden className="h-px" ref={loadMoreRef} />
        ) : null}
      </div>
    </section>
  );
};

export default StockHoldings;
