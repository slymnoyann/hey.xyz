import { useCallback, useEffect, useMemo } from "react";
import SearchGroupRow from "@/components/Search/SearchGroupRow";
import SearchNothingFound from "@/components/Search/SearchNothingFound";
import SearchRowSkeleton from "@/components/Search/SearchRowSkeleton";
import ListLoadMoreFooter from "@/components/Shared/ListLoadMoreFooter";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import { getSuggestedGroupSlug } from "@/data/suggestedGroupCatalog";
import { withoutHiddenGroups } from "@/helpers/hiddenGroups";
import {
  isLensSearchQueryLongEnough,
  normalizeSearchQuery
} from "@/helpers/normalizeSearchQuery";
import {
  catalogGroupNames,
  rankByNameMatch,
  refinePreviousResults
} from "@/helpers/search/searchResultRanking";
import { useLocale } from "@/hooks/useLocale";
import useMainColumnScrollLock from "@/hooks/useMainColumnScrollLock";
import useSearchedCatalogGroups from "@/hooks/useSearchedCatalogGroups";
import { formatTranslation } from "@/i18n/formatTranslation";
import {
  type GroupFragment,
  GroupsOrderBy,
  type GroupsRequest,
  PageSize,
  useGroupsQuery
} from "@/indexer/generated";
import {
  buildSearchRefreshKey,
  useSearchFeedManualRefreshStore
} from "@/store/non-persisted/search/useSearchFeedManualRefreshStore";
import { SearchTabFocus } from "./FeedType";

interface GroupsProps {
  isActive?: boolean;
  onOpen: () => void;
  onTabChange: (type: SearchTabFocus) => void;
  query: string;
}

/** The app's own communities come before others of the same name. */
const isCatalogGroup = ({ address }: GroupFragment): boolean =>
  getSuggestedGroupSlug(address) !== null;

const Groups = ({
  isActive = true,
  onOpen,
  onTabChange,
  query
}: GroupsProps) => {
  const { locale, t } = useLocale();
  const normalizedQuery = useMemo(() => normalizeSearchQuery(query), [query]);
  const canSearchGroups = isLensSearchQueryLongEnough(normalizedQuery);
  const request = useMemo<GroupsRequest>(
    () => ({
      filter: { searchQuery: normalizedQuery },
      orderBy: GroupsOrderBy.LatestFirst,
      pageSize: PageSize.Ten
    }),
    [normalizedQuery]
  );

  // Cache-first: going back to a query typed a moment ago (backspace, tab
  // switch) answers from the cache at once; the refresh control still refetches.
  const { data, error, fetchMore, loading, previousData, refetch } =
    useGroupsQuery({
      fetchPolicy: "cache-first",
      skip: !canSearchGroups,
      variables: { request }
    });
  const { refreshEpochByKey } = useSearchFeedManualRefreshStore();
  const searchRefreshEpoch =
    refreshEpochByKey[
      buildSearchRefreshKey(SearchTabFocus.Groups, normalizedQuery)
    ] ?? 0;

  useEffect(() => {
    if (!searchRefreshEpoch) {
      return;
    }

    void refetch();
  }, [normalizedQuery, refetch, searchRefreshEpoch]);

  const groupNames = useCallback(
    (group: GroupFragment) => [
      group.metadata?.name,
      ...catalogGroupNames(group.address, locale)
    ],
    [locale]
  );
  const { groups: catalogGroups } = useSearchedCatalogGroups(
    canSearchGroups ? normalizedQuery : ""
  );
  const serverItems = data?.groups?.items;
  const serverGroups = useMemo(
    () => (serverItems ? withoutHiddenGroups(serverItems) : undefined),
    [serverItems]
  );
  const groups = useMemo(() => {
    const isWaitingForQuery = loading && !serverGroups;
    const base = isWaitingForQuery
      ? refinePreviousResults(
          previousData?.groups?.items,
          normalizedQuery,
          groupNames,
          locale
        )
      : (serverGroups ?? []);
    const seen = new Set(base.map((group) => group.address.toLowerCase()));
    const extra = (catalogGroups ?? []).filter(
      (group) => !seen.has(group.address.toLowerCase())
    );
    const merged = rankByNameMatch(
      withoutHiddenGroups([...base, ...extra]),
      normalizedQuery,
      groupNames,
      locale,
      isCatalogGroup
    );

    return merged.length ? merged : serverGroups;
  }, [
    catalogGroups,
    groupNames,
    loading,
    locale,
    normalizedQuery,
    previousData?.groups?.items,
    serverGroups
  ]);
  const pageInfo = data?.groups?.pageInfo;
  const hasMore = pageInfo?.next;

  const handleEndReached = useCallback(async () => {
    if (hasMore) {
      await fetchMore({
        variables: { request: { ...request, cursor: pageInfo?.next } }
      });
    }
  }, [fetchMore, hasMore, pageInfo?.next, request]);

  useMainColumnScrollLock(isActive && Boolean(normalizedQuery), loading, {
    hasContent: Boolean(groups?.length)
  });

  if (loading && !groups?.length) {
    return (
      <div aria-busy="true" className="py-1">
        {Array.from({ length: 6 }, (_, index) => (
          <SearchRowSkeleton
            hasText
            isCommunity
            key={`search-group-${index}`}
          />
        ))}
      </div>
    );
  }

  // Before the empty state: a search that failed has not found nothing.
  if (error && !groups?.length) {
    return (
      <ErrorMessage
        className="m-4 sm:m-5"
        error={error}
        onRetry={refetch}
        title={t("search.failedLoadGroups")}
      />
    );
  }

  if (!groups?.length) {
    return (
      <SearchNothingFound
        feedType={SearchTabFocus.Groups}
        message={
          canSearchGroups
            ? formatTranslation(t("search.noGroups"), {
                query: normalizedQuery
              })
            : t("search.validation.queryMinLength")
        }
        onTabChange={canSearchGroups ? onTabChange : undefined}
      />
    );
  }

  return (
    <>
      <ul className="m-0 list-none py-1">
        {groups.map((group) => (
          <SearchGroupRow
            group={group}
            isActive={isActive}
            key={group.address}
            onOpen={onOpen}
          />
        ))}
      </ul>
      <ListLoadMoreFooter
        hasMore={Boolean(hasMore)}
        onLoadMore={handleEndReached}
      />
    </>
  );
};

export default Groups;
