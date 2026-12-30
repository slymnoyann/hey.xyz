import { useQueryClient } from "@tanstack/react-query";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState
} from "react";
import { useParams } from "react-router";
import { PROFILE_SHELL_CLASS } from "@/components/Account/profileLayout";
import BackButton from "@/components/Shared/BackButton";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import SidebarStockMoversCard from "@/components/Shared/Sidebar/SidebarStockMoversCard";
import Skeleton from "@/components/Shared/Skeleton";
import StockLoanNote from "@/components/Stock/Loan/StockLoanNote";
import StockCorporateActions from "@/components/Stock/StockCorporateActions";
import StockKeyStats from "@/components/Stock/StockKeyStats";
import StockPageActions from "@/components/Stock/StockPageActions";
import StockPositionBox from "@/components/Stock/StockPositionBox";
import StockPriceCard from "@/components/Stock/StockPriceCard";
import {
  rememberOpenStock,
  useStockBack
} from "@/components/Stock/useStockMorph";
import StockWhatIfSkeleton from "@/components/Stock/WhatIf/StockWhatIfSkeleton";
import StockWhatIfSlot from "@/components/Stock/WhatIf/StockWhatIfSlot";
import cn from "@/helpers/cn";
import getPostData from "@/helpers/getPostData";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import { loadStockWhatIf } from "@/helpers/loadStockWhatIf";
import { resolveTargetPostFromAny } from "@/helpers/postHelpers";
import { readStockBootstrap } from "@/helpers/readStockBootstrap";
import {
  findContentCashtags,
  stockCashtagSymbolCandidates
} from "@/helpers/resolveStockCashtag";
import { WHAT_IF_DEFAULT_PERIOD } from "@/helpers/stockWhatIf";
import {
  SURFACE_CARD_CLASS,
  SURFACE_INSET_CLASS
} from "@/helpers/surfaceLayers";
import {
  buildStockExplorerUrl,
  formatStockSymbol,
  resolveStockDisplayPrice,
  STOCK_DEFAULT_RANGE,
  type TokenizedStockCatalog,
  type TokenizedStockCatalogToken,
  tokenizedStockCatalogQueryKey,
  tokenizedStockQueryKey
} from "@/helpers/tokenizedStocks";
import { useIntersectionObserver } from "@/hooks/browserHooks";
import useHiddenStockAmounts from "@/hooks/useHiddenStockAmounts";
import { useLocale } from "@/hooks/useLocale";
import useTokenizedStock, {
  usePrefetchTokenizedStock,
  useTokenizedStockSymbols
} from "@/hooks/useTokenizedStock";
import { formatTranslation } from "@/i18n/formatTranslation";
import type { AnyPostFragment } from "@/indexer/generated";

/**
 * The posts list pulls in the post renderer, language detection and the
 * attachment helpers. None of that is needed to show the stock, so it loads
 * once the section comes within a screen of the viewport.
 */
const Posts = lazy(() => import("@/components/Search/Posts"));

const PostsSkeleton = () => (
  <div aria-busy="true" className="space-y-3">
    {[0, 1].map((slot) => (
      <div
        className={cn("space-y-2.5 rounded-control p-4", SURFACE_INSET_CLASS)}
        key={slot}
      >
        <div className="flex items-center gap-2.5">
          <Skeleton className="size-9 rounded-full" />
          <Skeleton className="h-3.5 w-32 rounded" />
        </div>
        <Skeleton className="h-3.5 w-full rounded" />
        <Skeleton className="h-3.5 w-2/3 rounded" />
      </div>
    ))}
  </div>
);

const DeferredStockPosts = ({
  filterPost,
  query
}: {
  filterPost: (post: AnyPostFragment) => boolean;
  query: string;
}) => {
  const [isNear, setIsNear] = useState(false);
  const [ref, entry] = useIntersectionObserver<HTMLDivElement>({
    rootMargin: "600px 0px",
    threshold: 0
  });

  if (!isNear && entry?.isIntersecting) {
    setIsNear(true);
  }

  return (
    <div ref={isNear ? undefined : ref}>
      {isNear ? (
        <Suspense fallback={<PostsSkeleton />}>
          <Posts filterPost={filterPost} query={query} />
        </Suspense>
      ) : (
        <PostsSkeleton />
      )}
    </div>
  );
};

/** What the catalog knows about the token itself: no company data exists. */
const StockTokenInfo = ({ token }: { token: TokenizedStockCatalogToken }) => {
  const { locale, t } = useLocale();
  const { data: detail } = useTokenizedStock(token.symbol, STOCK_DEFAULT_RANGE);
  const explorerUrl = buildStockExplorerUrl(token.contractAddress);
  const isin = detail?.isin ?? token.isin;
  const totalSupply = detail?.totalSupply ?? null;
  const shortContract = `${token.contractAddress.slice(0, 6)}…${token.contractAddress.slice(-4)}`;
  const rows = [
    isin ? { label: "ISIN", value: isin } : null,
    {
      href: explorerUrl,
      label: t("stock.browse.contract"),
      value: shortContract
    },
    totalSupply === null
      ? null
      : {
          // Every locale ends this string with {value}, so an empty value
          // leaves the bare label.
          label: formatTranslation(t("tokenizedStock.totalSupply"), {
            value: ""
          }).trim(),
          value: formatLocaleNumber(
            totalSupply,
            { maximumFractionDigits: 2 },
            locale
          )
        }
  ].filter(
    (row): row is { href?: string | null; label: string; value: string } =>
      Boolean(row)
  );

  return (
    <section className={cn(SURFACE_CARD_CLASS, "p-4 sm:p-5")}>
      <h2 className="mb-3 font-bold text-lg text-text-primary tracking-tight">
        {t("stock.browse.tokenInfo")}
      </h2>
      <dl className="divide-y divide-border-subtle text-sm">
        {rows.map((row) => (
          <div
            className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
            key={row.label}
          >
            <dt className="text-text-secondary">{row.label}</dt>
            <dd className="truncate font-medium text-text-primary tabular-nums">
              {row.href ? (
                <a
                  className={cn("hover:underline", FOCUS_RING_CLASS)}
                  href={row.href}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {row.value}
                </a>
              ) : (
                row.value
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

const WHAT_IF_TITLE_ID = "stock-what-if-title";
const WHAT_IF_CARD_CLASS = cn(
  SURFACE_CARD_CLASS,
  "isolate overflow-hidden px-4 pt-3 pb-4 sm:px-5 sm:pt-4 sm:pb-5"
);

const StockPriceSkeleton = () => (
  <div aria-busy="true" className={cn(SURFACE_CARD_CLASS, "p-4 sm:p-5")}>
    <div className="flex items-center gap-3">
      <Skeleton className="size-12 shrink-0 rounded-control sm:size-14" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <Skeleton className="h-5 w-32 max-w-full rounded sm:h-6" />
        <Skeleton className="h-3.5 w-16 rounded sm:w-44" />
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <Skeleton className="h-6 w-20 rounded sm:h-8 sm:w-28" />
        <Skeleton className="h-3.5 w-24 rounded sm:w-48" />
      </div>
    </div>
    <Skeleton className="mt-9 h-48 w-full rounded-control sm:h-60" />
    <Skeleton className="mt-5 h-4 w-20 rounded" />
    <Skeleton className="mt-3 h-9 w-full rounded-full" />
    <div className="mt-4 flex gap-2">
      <Skeleton className="h-11 flex-1 rounded-full" />
      <Skeleton className="h-11 flex-1 rounded-full" />
    </div>
  </div>
);

/**
 * The page's title. Once the big price has scrolled away the header says it
 * instead, so the figure the page is about never leaves the screen.
 */
const HeaderPrice = ({ token }: { token: TokenizedStockCatalogToken }) => {
  const { locale } = useLocale();
  const { data } = useTokenizedStock(token.symbol, STOCK_DEFAULT_RANGE);
  // The same rule as the big one: a list some minutes old may say otherwise.
  const price = resolveStockDisplayPrice(
    data?.price ?? null,
    token.price,
    token.priceIsStale ?? false
  );

  return price ? (
    <span
      aria-hidden
      className="value-swap font-medium text-base text-text-secondary tabular-nums"
    >
      {formatStockCurrency(price.value, locale)}
    </span>
  ) : null;
};

const findStockToken = (
  tokens: readonly TokenizedStockCatalogToken[],
  symbol: string
): TokenizedStockCatalogToken | null => {
  const candidates = new Set(
    stockCashtagSymbolCandidates(symbol).map((item) => item.toUpperCase())
  );

  return (
    tokens.find(
      (item) =>
        candidates.has(item.symbol.toUpperCase()) ||
        item.tickerAliases.some((alias) => candidates.has(alias.toUpperCase()))
    ) ?? null
  );
};

const StockDetail = () => {
  const { t } = useLocale();
  useHiddenStockAmounts();
  const queryClient = useQueryClient();
  const goBack = useStockBack();
  const prefetchStock = usePrefetchTokenizedStock();
  const { symbol = "" } = useParams();
  const [priceRef, priceEntry] = useIntersectionObserver<HTMLDivElement>({
    // The header covers the first 64px.
    rootMargin: "-64px 0px 0px 0px",
    threshold: 0
  });
  // React Router already decoded the param; decoding again threw a URIError
  // on any symbol holding a literal "%" and took the page down.
  const bareSymbol = symbol.replace(/^\$/, "");
  const displaySymbol = formatStockSymbol(bareSymbol);

  /**
   * The server embeds this page's token row and, when stored, its default
   * chart. Seeding the detail query here (before the card mounts) lets the
   * first paint draw the price and chart with no request at all.
   */
  const bootstrap = useMemo(() => {
    const embedded = readStockBootstrap(bareSymbol);

    if (embedded?.stock) {
      const key = tokenizedStockQueryKey(embedded.token.symbol, embedded.range);

      if (queryClient.getQueryData(key) === undefined) {
        queryClient.setQueryData(key, embedded.stock);
      }
    }

    return embedded;
  }, [bareSymbol, queryClient]);

  /**
   * Coming from the list, the stock is already known: its name, logo and price
   * are on screen in the same frame, and only the chart still loads. A lookup
   * here used to hold the whole page back on a skeleton.
   */
  const known = useMemo(
    () =>
      bootstrap?.token ??
      findStockToken(
        queryClient.getQueryData<TokenizedStockCatalog | null>(
          tokenizedStockCatalogQueryKey()
        )?.tokens ?? [],
        bareSymbol
      ),
    [bareSymbol, bootstrap, queryClient]
  );

  /**
   * Otherwise one scoped lookup resolves the symbol and bundles its default
   * chart, instead of downloading the whole 500+ stock catalog and then asking
   * for the chart separately.
   */
  const lookupSymbols = useMemo(
    () => (known ? [] : [bareSymbol.toUpperCase()]),
    [bareSymbol, known]
  );
  const {
    data: matchedTokens,
    isError,
    isPending,
    refetch
  } = useTokenizedStockSymbols(lookupSymbols);
  const token = useMemo(
    () =>
      known ??
      findStockToken(matchedTokens, bareSymbol) ??
      matchedTokens[0] ??
      null,
    [bareSymbol, known, matchedTokens]
  );

  // The second card's code and years of prices, asked for with the first's.
  useEffect(() => {
    void loadStockWhatIf();
  }, []);

  useEffect(() => {
    if (token) {
      prefetchStock(token.symbol, WHAT_IF_DEFAULT_PERIOD);
    }
  }, [prefetchStock, token]);

  // Going back, this stock's row in the list takes the logo over again.
  useEffect(() => {
    if (token) {
      rememberOpenStock(token.symbol);
    }
  }, [token]);

  const isPriceAway =
    priceEntry !== null &&
    !priceEntry.isIntersecting &&
    priceEntry.boundingClientRect.top < 64;

  const cashtagCandidateSet = useMemo(
    () =>
      new Set(
        stockCashtagSymbolCandidates(token?.symbol ?? bareSymbol).map((item) =>
          item.toUpperCase()
        )
      ),
    [bareSymbol, token?.symbol]
  );

  /**
   * Full-text search strips the leading `$`, so `$KOc` also returns unrelated
   * posts containing words like "Koç" or "Koc". Keep only posts (or their
   * quoted posts) that actually mention the stock's cashtag.
   */
  const matchesStockCashtag = useCallback(
    (post: AnyPostFragment): boolean => {
      if (cashtagCandidateSet.size === 0) {
        return true;
      }

      const target = resolveTargetPostFromAny(post);
      if (!target) {
        return false;
      }

      const texts = [
        getPostData(target.metadata)?.content ?? "",
        target.quoteOf
          ? (getPostData(target.quoteOf.metadata)?.content ?? "")
          : ""
      ];

      return texts.some((text) =>
        findContentCashtags(text).some((tag) => cashtagCandidateSet.has(tag))
      );
    },
    [cashtagCandidateSet]
  );

  return (
    <PageLayoutFeed
      sidebarCards={<SidebarStockMoversCard currentSymbol={displaySymbol} />}
      title={
        token
          ? formatTranslation(t("stock.detailTitle"), {
              name: token.name,
              symbol: formatStockSymbol(token.symbol).replace(/^\$/, "")
            })
          : displaySymbol
      }
    >
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton onBack={goBack} path="/stock" />}
        title={
          <span className="inline-flex items-baseline gap-2">
            {displaySymbol}
            {isPriceAway && token ? <HeaderPrice token={token} /> : null}
          </span>
        }
        titleAs="h1"
        titleEnd={token ? <StockPageActions token={token} /> : undefined}
      />
      <div className={cn(PROFILE_SHELL_CLASS, "min-w-0 overflow-x-clip")}>
        <div className="min-w-0 space-y-4 px-3.5 py-4 sm:p-5">
          {token ? (
            <>
              <StockPriceCard
                key={token.contractAddress}
                priceRef={priceRef}
                token={token}
              >
                <StockPositionBox token={token} />
                <StockLoanNote token={token} />
              </StockPriceCard>
              <section
                aria-labelledby={WHAT_IF_TITLE_ID}
                className={WHAT_IF_CARD_CLASS}
              >
                <StockWhatIfSlot
                  key={token.contractAddress}
                  titleId={WHAT_IF_TITLE_ID}
                  tokens={[token]}
                />
              </section>
              <StockKeyStats token={token} />
              <StockCorporateActions token={token} />
              <StockTokenInfo token={token} />
            </>
          ) : isPending ? (
            <>
              <StockPriceSkeleton />
              {/* Down to the fold, or the posts below jump when it fills. */}
              <div className={WHAT_IF_CARD_CLASS}>
                <StockWhatIfSkeleton isSingle titleId={WHAT_IF_TITLE_ID} />
              </div>
            </>
          ) : isError ? (
            <div
              className={cn(
                "flex flex-wrap items-center justify-between gap-2 rounded-control px-4 py-3 text-sm",
                SURFACE_INSET_CLASS
              )}
              role="alert"
            >
              <span className="text-text-secondary">{t("stock.error")}</span>
              <button
                className={cn(
                  "rounded-full bg-surface-raised px-3 py-1 font-medium text-text-primary text-xs transition-colors duration-150 ease-standard hover:bg-fill-control",
                  FOCUS_RING_CLASS
                )}
                onClick={() => void refetch()}
                type="button"
              >
                {t("common.retry")}
              </button>
            </div>
          ) : null}
          <section className="space-y-2.5 pt-1">
            <h2 className="px-1 font-bold text-lg text-text-primary tracking-tight">
              {`${displaySymbol} · ${t("search.posts")}`}
            </h2>
            <DeferredStockPosts
              filterPost={matchesStockCashtag}
              query={displaySymbol}
            />
          </section>
        </div>
      </div>
    </PageLayoutFeed>
  );
};

export default StockDetail;
