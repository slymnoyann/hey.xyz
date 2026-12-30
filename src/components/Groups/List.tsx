import { ChevronRightIcon, UserGroupIcon } from "@heroicons/react/24/outline";
import { useCallback, useMemo } from "react";
import { Link } from "react-router";
import SingleGroup from "@/components/Shared/Group/SingleGroup";
import ListLoadMoreFooter from "@/components/Shared/ListLoadMoreFooter";
import GroupListShimmer from "@/components/Shared/Shimmer/GroupListShimmer";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { GroupsFeedType } from "@/data/enums";
import cn from "@/helpers/cn";
import { withoutHiddenGroups } from "@/helpers/hiddenGroups";
import { SURFACE_INSET_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import useMainColumnScrollLock from "@/hooks/useMainColumnScrollLock";
import {
  GroupsOrderBy,
  type GroupsRequest,
  PageSize,
  useGroupsQuery
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface ListProps {
  feedType: GroupsFeedType;
}

const List = ({ feedType }: ListProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();

  const request: GroupsRequest = useMemo(
    () => ({
      filter: {
        ...(feedType === GroupsFeedType.Member && {
          member: currentAccount?.address
        }),
        ...(feedType === GroupsFeedType.Managed && {
          managedBy: {
            address: currentAccount?.address,
            includeOwners: true
          }
        })
      },
      orderBy: GroupsOrderBy.LatestFirst,
      pageSize: PageSize.Fifty
    }),
    [currentAccount?.address, feedType]
  );

  const { data, error, fetchMore, loading, refetch } = useGroupsQuery({
    skip: !currentAccount?.address,
    variables: { request }
  });

  const groups = withoutHiddenGroups(data?.groups?.items ?? []);
  const pageInfo = data?.groups?.pageInfo;
  const hasMore = pageInfo?.next;

  const handleEndReached = useCallback(async () => {
    if (!hasMore) {
      return;
    }

    await fetchMore({
      variables: { request: { ...request, cursor: pageInfo?.next } }
    });
  }, [fetchMore, hasMore, pageInfo?.next, request]);

  useMainColumnScrollLock(true, loading, {
    hasContent: Boolean(groups?.length)
  });

  if (loading) {
    return (
      <div
        className={cn("overflow-hidden rounded-control", SURFACE_INSET_CLASS)}
      >
        <GroupListShimmer />
      </div>
    );
  }

  if (error) {
    return (
      <ErrorMessage
        className="px-1 py-3"
        error={error}
        onRetry={refetch}
        title={t("groups.failedToLoad")}
      />
    );
  }

  if (!groups?.length) {
    return (
      <EmptyState
        hideCard
        icon={<UserGroupIcon className="size-icon-3xl" />}
        message={
          <div className="space-y-3">
            <p>{t("groups.empty")}</p>
            <Link
              className="inline-flex min-h-11 items-center gap-1 rounded-full border border-border-default bg-surface-raised px-4 font-semibold text-sm text-text-primary transition-colors duration-150 ease-standard hover:border-border-strong hover:bg-surface-hover dark:border-border-strong"
              to="/community"
            >
              <span>{t("sidebar.popularCommunities.title")}</span>
              <ChevronRightIcon aria-hidden className="size-icon-sm shrink-0" />
            </Link>
          </div>
        }
      />
    );
  }

  const groupRows = groups.map((group) => (
    <div className="px-4 py-3 sm:px-5" key={group.address}>
      <SingleGroup group={group} isBig showDescription />
    </div>
  ));

  return (
    <div
      className={cn(
        "virtual-divider-list-window overflow-hidden rounded-control",
        SURFACE_INSET_CLASS
      )}
    >
      {groupRows}
      <ListLoadMoreFooter
        hasMore={Boolean(hasMore)}
        onLoadMore={handleEndReached}
        scrollRootRef={mainColumnScrollRef ?? undefined}
      />
    </div>
  );
};

export default List;
