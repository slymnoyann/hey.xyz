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
  type FollowersYouKnowRequest,
  PageSize,
  useFollowersYouKnowQuery
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { accountsList } from "@/variants";

interface FollowersYouKnowProps {
  username: string;
  address: string;
}

const FollowersYouKnow = ({ username, address }: FollowersYouKnowProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();

  const request: FollowersYouKnowRequest = {
    observer: currentAccount?.address,
    pageSize: PageSize.Fifty,
    target: address
  };

  const { data, error, fetchMore, loading } = useFollowersYouKnowQuery({
    skip: !address,
    variables: { request }
  });

  const followersYouKnow = data?.followersYouKnow?.items;
  const pageInfo = data?.followersYouKnow?.pageInfo;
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

  if (!followersYouKnow?.length) {
    return (
      <EmptyState
        hideCard
        icon={<UsersIcon className="size-icon-3xl" />}
        message={
          <div>
            <span className="mr-1 font-bold">{username}</span>
            <span>{t("account.followersModal.mutualEmpty")}</span>
          </div>
        }
      />
    );
  }

  if (error) {
    return (
      <ErrorMessage
        className="m-5"
        error={error}
        title={t("shared.followers.failedToLoadMutual")}
      />
    );
  }

  return (
    <div className="max-h-[80vh] overflow-y-auto">
      {followersYouKnow.map((follower, index) => (
        <motion.div
          animate="visible"
          className={cn(
            "divider p-5",
            index === followersYouKnow.length - 1 && "border-b-0"
          )}
          initial="hidden"
          key={follower.follower.address}
          variants={accountsList}
        >
          <SingleAccount
            account={follower.follower}
            hideFollowButton={
              currentAccount?.address === follower.follower.address
            }
            hideUnfollowButton={
              currentAccount?.address === follower.follower.address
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

export default FollowersYouKnow;
