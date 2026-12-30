import { type ReactNode, useCallback, useMemo, useRef } from "react";
import { Navigate, useSearchParams } from "react-router";
import { pageTabPanelClass } from "@/components/Shared/layoutShell";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import SearchInput from "@/components/Shared/Search";
import TokenizedStockSearchCard from "@/components/Shared/TokenizedStock/TokenizedStockSearchCard";
import {
  normalizeHashtagToken,
  resolveSearchTopicToken
} from "@/helpers/extractHashtagsFromContent";
import {
  normalizeAccountSearchQuery,
  normalizeSearchQuery
} from "@/helpers/normalizeSearchQuery";
import { resolveDefaultSearchTab } from "@/helpers/resolveDefaultSearchTab";
import { resolveStockCashtag } from "@/helpers/resolveStockCashtag";
import {
  buildStockSearchPath,
  buildTokenizedStockSymbolIndex,
  formatStockSymbol
} from "@/helpers/tokenizedStocks";
import { useDebounce } from "@/hooks/browserHooks";
import { useLocale } from "@/hooks/useLocale";
import { useTabPanelEntrance } from "@/hooks/useTabPanelEntrance";
import { useTabSwipe } from "@/hooks/useTabSwipe";
import { useTokenizedStockCatalog } from "@/hooks/useTokenizedStock";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { useSearchStore } from "@/store/persisted/useSearchStore";
import Accounts from "./Accounts";
import FeedType, { SEARCH_TABS, SearchTabFocus } from "./FeedType";
import Groups from "./Groups";
import Posts from "./Posts";
import SearchGuestPostsGate from "./SearchGuestPostsGate";
import SearchShortcuts from "./SearchShortcuts";
import SearchStart from "./SearchStart";

const SearchTabPanel = ({
  active,
  children
}: {
  active: boolean;
  children: ReactNode;
}) => (
  <div aria-hidden={!active} hidden={!active}>
    {children}
  </div>
);

/**
 * The hidden tabs search the same text once typing has paused this long. They
 * used to search every keystroke too: typing "crypto" sent 14 searches, and
 * the extra posts and groups queries shared the connection and the indexer
 * with the accounts query the reader was waiting for. Hovering or pressing a
 * tab still prefetches it at once (FeedType).
 */
const HIDDEN_TAB_QUERY_DELAY_MS = 600;

const FEED_TYPES = {
  accounts: SearchTabFocus.Accounts,
  groups: SearchTabFocus.Groups,
  posts: SearchTabFocus.Posts
} as const;

const Search = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { addRecent } = useSearchStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawQuery = searchParams.get("q") ?? "";
  const cashtagToken = rawQuery.trim().startsWith("$")
    ? resolveSearchTopicToken(rawQuery)
    : null;
  const { data: stockCatalog, isSuccess: isStockCatalogReady } =
    useTokenizedStockCatalog(cashtagToken !== null);
  const indexableStock =
    cashtagToken && isStockCatalogReady
      ? resolveStockCashtag(
          cashtagToken,
          buildTokenizedStockSymbolIndex(stockCatalog ?? null)
        )
      : null;
  const type = resolveDefaultSearchTab(rawQuery, searchParams.get("type"));
  const feedType = FEED_TYPES[type];

  const accountQuery = useMemo(
    () => normalizeAccountSearchQuery(rawQuery),
    [rawQuery]
  );
  const contentQuery = useMemo(
    () => normalizeSearchQuery(rawQuery),
    [rawQuery]
  );
  const hasQuery = accountQuery.length > 0 || contentQuery.length > 0;
  const settledRawQuery = useDebounce(rawQuery, HIDDEN_TAB_QUERY_DELAY_MS);
  const settledAccountQuery = useMemo(
    () => normalizeAccountSearchQuery(settledRawQuery),
    [settledRawQuery]
  );
  const settledContentQuery = useMemo(
    () => normalizeSearchQuery(settledRawQuery),
    [settledRawQuery]
  );

  // The tab stands in for the one before it: back leaves the search, however
  // many tabs were looked at on the way.
  const setFeedType = useCallback(
    (nextType: SearchTabFocus) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.set("type", nextType.toLowerCase());
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );
  const rememberQuery = useCallback(
    () => addRecent({ kind: "query", value: contentQuery }),
    [addRecent, contentQuery]
  );

  const panelRef = useRef<HTMLDivElement>(null);
  const tabIndex = SEARCH_TABS.indexOf(feedType);
  const swipeHandlers = useTabSwipe({
    nextTab: SEARCH_TABS[tabIndex + 1] ?? null,
    onSwipe: (tab) => setFeedType(tab as SearchTabFocus),
    panelRef,
    previousTab: SEARCH_TABS[tabIndex - 1] ?? null
  });
  useTabPanelEntrance(panelRef, SEARCH_TABS, feedType);

  const stockSymbol = indexableStock
    ? formatStockSymbol(indexableStock.symbol)
    : null;
  const searchTitle = stockSymbol
    ? formatTranslation(t("search.stockDocumentTitle"), { symbol: stockSymbol })
    : hasQuery
      ? formatTranslation(t("search.documentTitle"), {
          query: contentQuery || accountQuery
        })
      : t("navbar.search");
  const searchDescription = stockSymbol
    ? formatTranslation(t("search.stockDocumentDescription"), {
        name: indexableStock?.name ?? stockSymbol,
        symbol: stockSymbol
      })
    : undefined;
  const canonicalPath = indexableStock
    ? buildStockSearchPath(indexableStock.symbol)
    : hasQuery
      ? `/search?q=${encodeURIComponent(rawQuery.trim())}&type=${type}`
      : undefined;
  const looksLikeStockQuery = rawQuery.trim().startsWith("$");
  const noIndex = looksLikeStockQuery
    ? isStockCatalogReady && !indexableStock
    : true;

  const tag = normalizeHashtagToken(rawQuery);

  if (tag && rawQuery.trim().startsWith("#") && !searchParams.has("type")) {
    return <Navigate replace to={`/topic/${encodeURIComponent(tag)}`} />;
  }

  return (
    <PageLayoutFeed
      canonicalPath={canonicalPath}
      description={searchDescription}
      hideAuthButtons
      hideSearch
      noFollow={noIndex}
      noIndex={noIndex}
      title={searchTitle}
    >
      <MobileScrollLinkedPageHeader
        flatTop
        hideTitle
        resetKey={feedType}
        title={t("navbar.search")}
        titleAs="h1"
        titleEnd={
          <SearchInput
            compact
            liveNavigate
            placeholder={t("search.fieldPlaceholder")}
          />
        }
        trailing={
          <FeedType
            feedType={feedType}
            isOpen={hasQuery}
            onChange={setFeedType}
            prefetchQuery={rawQuery}
            searchQuery={
              feedType === SearchTabFocus.Accounts ? accountQuery : contentQuery
            }
          />
        }
      />
      <div
        className={pageTabPanelClass(!currentAccount)}
        {...(hasQuery ? swipeHandlers : {})}
      >
        {hasQuery ? (
          <div className="motion-fade-in" ref={panelRef}>
            <SearchShortcuts
              feedType={feedType}
              onOpen={rememberQuery}
              query={contentQuery}
              tag={tag}
            />
            {feedType === SearchTabFocus.Posts ? (
              <TokenizedStockSearchCard query={rawQuery} />
            ) : null}
            <SearchTabPanel active={feedType === SearchTabFocus.Accounts}>
              <Accounts
                isActive={feedType === SearchTabFocus.Accounts}
                onTabChange={setFeedType}
                query={
                  feedType === SearchTabFocus.Accounts
                    ? accountQuery
                    : settledAccountQuery
                }
              />
            </SearchTabPanel>
            <SearchTabPanel active={feedType === SearchTabFocus.Posts}>
              {currentAccount ? (
                // Any tap on a result says that the words led somewhere.
                <div onClickCapture={rememberQuery}>
                  <Posts
                    isActive={feedType === SearchTabFocus.Posts}
                    onTabChange={setFeedType}
                    query={
                      feedType === SearchTabFocus.Posts
                        ? contentQuery
                        : settledContentQuery
                    }
                  />
                </div>
              ) : (
                <SearchGuestPostsGate />
              )}
            </SearchTabPanel>
            <SearchTabPanel active={feedType === SearchTabFocus.Groups}>
              <Groups
                isActive={feedType === SearchTabFocus.Groups}
                onOpen={rememberQuery}
                onTabChange={setFeedType}
                query={
                  feedType === SearchTabFocus.Groups
                    ? contentQuery
                    : settledContentQuery
                }
              />
            </SearchTabPanel>
          </div>
        ) : (
          <SearchStart />
        )}
      </div>
    </PageLayoutFeed>
  );
};

export default Search;
