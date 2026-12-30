import { NoSymbolIcon } from "@heroicons/react/24/outline";
import { useCallback } from "react";
import SingleAccount from "@/components/Shared/Account/SingleAccount";
import ListLoadMoreFooter from "@/components/Shared/ListLoadMoreFooter";
import SingleAccountShimmer from "@/components/Shared/Shimmer/SingleAccountShimmer";
import Button from "@/components/Shared/UI/Button";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import { hapticSelection } from "@/helpers/haptics";
import { useLocale } from "@/hooks/useLocale";
import {
  type AccountsBlockedRequest,
  PageSize,
  useAccountsBlockedQuery
} from "@/indexer/generated";
import { useBlockAlertStore } from "@/store/non-persisted/alert/useBlockAlertStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const List = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { setShowBlockOrUnblockAlert } = useBlockAlertStore();

  const request: AccountsBlockedRequest = { pageSize: PageSize.Fifty };
  const { data, error, fetchMore, loading, refetch } = useAccountsBlockedQuery({
    skip: !currentAccount?.address,
    variables: { request }
  });

  const accountsBlocked = data?.accountsBlocked?.items;
  const pageInfo = data?.accountsBlocked?.pageInfo;
  const hasMore = pageInfo?.next;

  const handleEndReached = useCallback(async () => {
    if (hasMore) {
      await fetchMore({
        variables: { request: { ...request, cursor: pageInfo?.next } }
      });
    }
  }, [fetchMore, hasMore, pageInfo?.next, request]);

  if (loading) {
    return (
      <div aria-busy="true" className="divide-y divide-border-default">
        {Array.from({ length: 4 }, (_, index) => (
          <div className="px-4 py-3 sm:px-5" key={`blocked-skeleton-${index}`}>
            <SingleAccountShimmer showFollowUnfollowButton />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <ErrorMessage
        className="m-5"
        error={error}
        onRetry={() => refetch()}
        title={t("settings.blocked.failedToLoad")}
      />
    );
  }

  if (!accountsBlocked?.length) {
    return (
      <EmptyState
        hideCard
        icon={<NoSymbolIcon className="size-icon-3xl" />}
        message={t("settings.blocked.empty")}
      />
    );
  }

  return (
    <div className="virtual-divider-list-window">
      {accountsBlocked.map((accountBlocked) => (
        <div
          className="flex min-h-11 items-center justify-between gap-3 px-4 py-3 sm:px-5"
          key={accountBlocked.account.address}
        >
          <SingleAccount
            account={accountBlocked.account}
            hideFollowButton
            hideUnfollowButton
          />
          <Button
            onClick={() => {
              hapticSelection();
              umami.track("open_unblock_from_list");
              setShowBlockOrUnblockAlert(true, accountBlocked.account);
            }}
            outline
          >
            {t("settings.blocked.unblock")}
          </Button>
        </div>
      ))}
      <ListLoadMoreFooter
        hasMore={Boolean(hasMore)}
        onLoadMore={handleEndReached}
      />
    </div>
  );
};

export default List;
