import { UsersIcon } from "@heroicons/react/24/outline";
import { useCallback, useEffect } from "react";
import { useAccount } from "wagmi";
import SingleAccount from "@/components/Shared/Account/SingleAccount";
import ListLoadMoreFooter from "@/components/Shared/ListLoadMoreFooter";
import SingleAccountShimmer from "@/components/Shared/Shimmer/SingleAccountShimmer";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import { useLocale } from "@/hooks/useLocale";
import {
  type AccountsAvailableRequest,
  type LastLoggedInAccountRequest,
  ManagedAccountsVisibility,
  useAccountsAvailableQuery
} from "@/indexer/generated";

const List = () => {
  const { t } = useLocale();
  const { address } = useAccount();

  const lastLoggedInAccountRequest: LastLoggedInAccountRequest = { address };
  const accountsAvailableRequest: AccountsAvailableRequest = {
    hiddenFilter: ManagedAccountsVisibility.All,
    managedBy: address
  };

  const { data, error, fetchMore, loading, refetch } =
    useAccountsAvailableQuery({
      variables: {
        accountsAvailableRequest,
        lastLoggedInAccountRequest
      }
    });

  useEffect(() => {
    refetch();
  }, [refetch]);

  const accountsAvailable = data?.accountsAvailable.items;
  const pageInfo = data?.accountsAvailable?.pageInfo;
  const hasMore = pageInfo?.next;

  const handleEndReached = useCallback(async () => {
    if (hasMore) {
      await fetchMore({
        variables: {
          accountsAvailableRequest: {
            ...accountsAvailableRequest,
            cursor: pageInfo.next
          },
          lastLoggedInAccountRequest
        }
      });
    }
  }, [
    fetchMore,
    hasMore,
    pageInfo?.next,
    accountsAvailableRequest,
    lastLoggedInAccountRequest
  ]);

  if (loading) {
    return (
      <div aria-busy="true" className="divide-y divide-border-default">
        {Array.from({ length: 3 }, (_, index) => (
          <div className="py-2.5" key={`managed-account-skeleton-${index}`}>
            <SingleAccountShimmer />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <ErrorMessage
        error={error}
        title={t("settings.managerPage.failedLoadManaged")}
      />
    );
  }

  if (!accountsAvailable?.length) {
    return (
      <EmptyState
        hideCard
        icon={<UsersIcon className="size-icon-3xl" />}
        message={t("settings.managerPage.emptyManaged")}
      />
    );
  }

  return (
    <>
      {accountsAvailable.map((accountAvailable) => (
        <div
          className="flex min-h-11 items-center justify-between gap-3 py-2.5"
          key={accountAvailable.account.address}
        >
          <SingleAccount
            account={accountAvailable.account}
            hideFollowButton
            hideUnfollowButton
          />
        </div>
      ))}
      <ListLoadMoreFooter
        hasMore={Boolean(hasMore)}
        onLoadMore={handleEndReached}
      />
    </>
  );
};

export default List;
