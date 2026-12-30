import { useCallback, useEffect, useMemo, useState } from "react";
import SearchAccountRow from "@/components/Search/SearchAccountRow";
import SearchNothingFound from "@/components/Search/SearchNothingFound";
import SearchRowSkeleton from "@/components/Search/SearchRowSkeleton";
import { preloadAccountRowBio } from "@/components/Shared/Account/AccountRow/loadBio";
import ListLoadMoreFooter from "@/components/Shared/ListLoadMoreFooter";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import { BulkFollowStatusProvider } from "@/context/BulkFollowStatusContext";
import { normalizeAccountSearchQuery } from "@/helpers/normalizeSearchQuery";
import { rankAccountResults } from "@/helpers/search/rankAccountSearch";
import { refinePreviousResults } from "@/helpers/search/searchResultRanking";
import useAccountSearchExtras from "@/hooks/useAccountSearchExtras";
import { useLocale } from "@/hooks/useLocale";
import useMainColumnScrollLock from "@/hooks/useMainColumnScrollLock";
import { formatTranslation } from "@/i18n/formatTranslation";
import {
  type AccountFragment,
  AccountsOrderBy,
  type AccountsRequest,
  PageSize,
  useAccountsQuery
} from "@/indexer/generated";
import {
  buildSearchRefreshKey,
  useSearchFeedManualRefreshStore
} from "@/store/non-persisted/search/useSearchFeedManualRefreshStore";
import { useSearchStore } from "@/store/persisted/useSearchStore";
import { SearchTabFocus } from "./FeedType";

const SEARCH_LOAD_TIMEOUT_MS = 12_000;
/** Matches the request's `PageSize.Ten`. */
const FIRST_PAGE_SIZE = 10;

const accountSearchNames = (account: AccountFragment) => [
  account.username?.localName,
  account.metadata?.name
];

interface AccountsProps {
  isActive?: boolean;
  onTabChange: (type: SearchTabFocus) => void;
  query: string;
}

const Accounts = ({ isActive = true, onTabChange, query }: AccountsProps) => {
  const { t } = useLocale();
  const { addRecent } = useSearchStore();
  const normalizedQuery = useMemo(
    () => normalizeAccountSearchQuery(query),
    [query]
  );
  const request = useMemo<AccountsRequest>(
    () => ({
      filter: { searchBy: { localNameQuery: normalizedQuery } },
      orderBy: AccountsOrderBy.BestMatch,
      pageSize: PageSize.Ten
    }),
    [normalizedQuery]
  );

  // Cache-first: a query typed a moment ago (backspace, tab switch) answers
  // from the cache at once; the refresh control still refetches.
  const { data, error, fetchMore, loading, previousData, refetch } =
    useAccountsQuery({
      fetchPolicy: "cache-first",
      skip: !normalizedQuery,
      variables: { request }
    });
  const { refreshEpochByKey } = useSearchFeedManualRefreshStore();
  const searchRefreshEpoch =
    refreshEpochByKey[
      buildSearchRefreshKey(SearchTabFocus.Accounts, normalizedQuery)
    ] ?? 0;

  useEffect(() => {
    if (!searchRefreshEpoch) {
      return;
    }

    void refetch();
  }, [normalizedQuery, refetch, searchRefreshEpoch]);

  const { extras, popularityOf, tierOf } = useAccountSearchExtras(
    normalizedQuery,
    isActive
  );
  const serverAccounts = data?.accounts?.items as AccountFragment[] | undefined;
  const accounts = useMemo(() => {
    if (loading && !serverAccounts) {
      const refined = refinePreviousResults(
        previousData?.accounts?.items as AccountFragment[] | undefined,
        normalizedQuery,
        accountSearchNames
      );

      return refined.length ? refined : undefined;
    }

    if (!serverAccounts) {
      return undefined;
    }

    // The first page, with what Lens' best match missed, is ranked as one
    // list; later pages are appended in the API's order, so rows already on
    // screen do not move when more load.
    const firstPage = serverAccounts.slice(0, FIRST_PAGE_SIZE);
    const ranked = rankAccountResults([...firstPage, ...extras], {
      popularityOf,
      query: normalizedQuery,
      tierOf
    });
    const shown = new Set(
      ranked.map((account) => account.address.toLowerCase())
    );

    return [
      ...ranked,
      ...serverAccounts
        .slice(FIRST_PAGE_SIZE)
        .filter((account) => !shown.has(account.address.toLowerCase()))
    ];
  }, [
    extras,
    loading,
    normalizedQuery,
    popularityOf,
    previousData?.accounts?.items,
    serverAccounts,
    tierOf
  ]);
  const pageInfo = data?.accounts?.pageInfo;
  const hasMore = pageInfo?.next;

  const [loadTimedOut, setLoadTimedOut] = useState(false);
  const accountAddresses = accounts?.map((account) => account.address) ?? [];

  useEffect(() => {
    if (!loading || accounts?.length) {
      setLoadTimedOut(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setLoadTimedOut(true);
    }, SEARCH_LOAD_TIMEOUT_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [accounts?.length, loading, normalizedQuery]);

  const handleRetry = useCallback(() => {
    setLoadTimedOut(false);
    void refetch();
  }, [refetch]);

  const handleEndReached = useCallback(async () => {
    if (hasMore) {
      await fetchMore({
        variables: { request: { ...request, cursor: pageInfo?.next } }
      });
    }
  }, [fetchMore, hasMore, pageInfo?.next, request]);

  const handleOpen = useCallback(
    ({ address }: AccountFragment) =>
      addRecent({ kind: "account", value: address }),
    [addRecent]
  );

  const isWaiting = loading && !accounts?.length && !loadTimedOut;

  // The rows are about to need it; with it there they do not grow afterwards.
  useEffect(() => preloadAccountRowBio(), []);

  useMainColumnScrollLock(isActive && Boolean(normalizedQuery), isWaiting, {
    hasContent: Boolean(accounts?.length)
  });

  if (isWaiting) {
    return (
      <div aria-busy="true" className="py-1">
        {Array.from({ length: 6 }, (_, index) => (
          <SearchRowSkeleton hasText key={`search-account-${index}`} />
        ))}
      </div>
    );
  }

  // Before the empty state: a search that failed has not found nobody.
  if ((error || loadTimedOut) && !accounts?.length) {
    return (
      <ErrorMessage
        className="m-4 sm:m-5"
        error={error ?? new Error(t("search.failedLoadAccounts"))}
        onRetry={handleRetry}
        title={t("search.failedLoadAccounts")}
      />
    );
  }

  if (!accounts?.length) {
    return (
      <SearchNothingFound
        feedType={SearchTabFocus.Accounts}
        message={
          // "@" or "lens/" alone normalizes to nothing: there is no name to
          // quote, so ask for one instead of printing empty quotes.
          normalizedQuery
            ? formatTranslation(t("search.noAccounts"), {
                query: normalizedQuery
              })
            : t("search.validation.queryMin")
        }
        onTabChange={normalizedQuery ? onTabChange : undefined}
      />
    );
  }

  return (
    <BulkFollowStatusProvider accountAddresses={accountAddresses}>
      <ul className="m-0 list-none py-1">
        {accounts.map((account) => (
          <SearchAccountRow
            account={account}
            hasBio
            key={account.address}
            onOpen={handleOpen}
          />
        ))}
      </ul>
      <ListLoadMoreFooter
        hasMore={Boolean(hasMore)}
        onLoadMore={handleEndReached}
      />
    </BulkFollowStatusProvider>
  );
};

export default Accounts;
