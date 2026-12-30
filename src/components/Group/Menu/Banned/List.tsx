import { NoSymbolIcon } from "@heroicons/react/24/outline";
import { motion } from "motion/react";
import { useCallback, useMemo } from "react";
import SingleAccount from "@/components/Shared/Account/SingleAccount";
import ListLoadMoreFooter from "@/components/Shared/ListLoadMoreFooter";
import AccountListShimmer from "@/components/Shared/Shimmer/AccountListShimmer";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import { buildGroupBannedAccountsRequest } from "@/helpers/buildGroupBannedAccountsRequest";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";
import {
  type GroupFragment,
  PageSize,
  useAdminsForQuery,
  useGroupBannedAccountsQuery
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { accountsList } from "@/variants";
import AdminActions from "./Actions";

interface BannedListProps {
  group: GroupFragment;
}

const BannedList = ({ group }: BannedListProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();

  const request = useMemo(
    () => buildGroupBannedAccountsRequest(group.address),
    [group.address]
  );

  const { data, error, fetchMore, loading } = useGroupBannedAccountsQuery({
    skip: !group.address,
    variables: { request }
  });

  const { data: admins } = useAdminsForQuery({
    skip: !currentAccount?.address || !group.address,
    variables: {
      request: {
        address: group.address,
        pageSize: PageSize.Fifty
      }
    }
  });

  const adminAddresses = admins?.adminsFor.items.map(
    (item) => item.account.address
  );
  const accounts = data?.groupBannedAccounts.items;
  const pageInfo = data?.groupBannedAccounts.pageInfo;
  const hasMore = pageInfo?.next;

  const handleEndReached = useCallback(async () => {
    if (hasMore) {
      await fetchMore({
        variables: { request: { ...request, cursor: pageInfo?.next } }
      });
    }
  }, [fetchMore, hasMore, pageInfo?.next, request]);

  if (loading) {
    return <AccountListShimmer />;
  }

  if (error) {
    return (
      <ErrorMessage
        className="m-5"
        error={error}
        title={t("group.banned.failedToLoad")}
      />
    );
  }

  if (!accounts?.length) {
    return (
      <div className="p-5">
        <EmptyState
          hideCard
          icon={<NoSymbolIcon className="size-icon-3xl" />}
          message={t("group.banned.empty")}
        />
      </div>
    );
  }

  return (
    <div className="max-h-[80vh] overflow-y-auto">
      {accounts.map((banned, index) => (
        <motion.div
          animate="visible"
          className={cn(
            "divider p-5",
            index === accounts.length - 1 && "border-b-0"
          )}
          initial="hidden"
          key={banned.account.address}
          variants={accountsList}
        >
          <SingleAccount
            account={banned.account}
            action={
              <AdminActions
                account={banned.account}
                admins={adminAddresses}
                group={group}
              />
            }
            hideFollowButton={
              currentAccount?.address === banned.account.address
            }
            hideUnfollowButton={
              currentAccount?.address === banned.account.address
            }
            showBio
            showUserPreview={false}
          />
        </motion.div>
      ))}
      <ListLoadMoreFooter
        compact
        hasMore={Boolean(hasMore)}
        onLoadMore={handleEndReached}
      />
    </div>
  );
};

export default BannedList;
