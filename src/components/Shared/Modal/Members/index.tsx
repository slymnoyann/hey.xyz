import { UsersIcon } from "@heroicons/react/24/outline";
import { motion } from "motion/react";
import { useCallback } from "react";
import SingleAccount from "@/components/Shared/Account/SingleAccount";
import ListLoadMoreFooter from "@/components/Shared/ListLoadMoreFooter";
import AccountListShimmer from "@/components/Shared/Shimmer/AccountListShimmer";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";
import {
  type GroupFragment,
  type GroupMembersRequest,
  PageSize,
  useGroupMembersQuery
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { accountsList } from "@/variants";

interface MembersProps {
  group: GroupFragment;
}

const Members = ({ group }: MembersProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();

  const request: GroupMembersRequest = {
    group: group.address,
    pageSize: PageSize.Fifty
  };

  const { data, loading, error, fetchMore } = useGroupMembersQuery({
    skip: !group.address,
    variables: { request }
  });

  const groupMembers = data?.groupMembers?.items;
  const pageInfo = data?.groupMembers?.pageInfo;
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

  if (!groupMembers?.length) {
    return (
      <EmptyState
        hideCard
        icon={<UsersIcon className="size-icon-3xl" />}
        message={t("group.members.empty")}
      />
    );
  }

  if (error) {
    return (
      <ErrorMessage
        className="m-5"
        error={error}
        title={t("group.members.failedToLoad")}
      />
    );
  }

  return (
    <div className="max-h-[80vh] overflow-y-auto">
      {groupMembers.map((member, index) => (
        <motion.div
          animate="visible"
          className={cn(
            "divider p-5",
            index === groupMembers.length - 1 && "border-b-0"
          )}
          initial="hidden"
          key={member.account.address}
          variants={accountsList}
        >
          <SingleAccount
            account={member.account}
            hideFollowButton={
              currentAccount?.address === member.account.address
            }
            hideUnfollowButton={
              currentAccount?.address === member.account.address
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

export default Members;
