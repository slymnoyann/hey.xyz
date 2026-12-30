import { UsersIcon } from "@heroicons/react/24/outline";
import { useCallback } from "react";
import SingleAccount from "@/components/Shared/Account/SingleAccount";
import ListLoadMoreFooter from "@/components/Shared/ListLoadMoreFooter";
import AccountListShimmer from "@/components/Shared/Shimmer/AccountListShimmer";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";
import type { FollowersRequest } from "@/indexer/generated";
import { PageSize, useFollowersQuery } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface FollowersProps {
  username: string;
  address: string;
  /** Modal keeps an inner scrollport; page uses the main column scroll. */
  layout?: "modal" | "page";
}

const Followers = ({ username, address, layout = "modal" }: FollowersProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();

  const request: FollowersRequest = {
    account: address,
    pageSize: PageSize.Fifty
  };

  const { data, error, fetchMore, loading, refetch } = useFollowersQuery({
    skip: !address,
    variables: { request }
  });

  const followers = data?.followers?.items;
  const pageInfo = data?.followers?.pageInfo;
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
        onRetry={refetch}
        title={t("shared.followers.failedToLoad")}
      />
    );
  }

  if (!followers?.length) {
    return (
      <EmptyState
        hideCard
        icon={<UsersIcon className="size-icon-3xl" />}
        message={
          <div>
            <span className="mr-1 font-bold">@{username}</span>
            <span>{t("account.followersModal.empty")}</span>
          </div>
        }
      />
    );
  }

  const list = (
    <>
      {followers.map((follower, index) => (
        <div
          className={cn(
            "divider px-4 py-3.5 sm:p-5",
            index === followers.length - 1 && "border-b-0"
          )}
          key={follower.follower.address}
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
        </div>
      ))}
      <ListLoadMoreFooter
        compact
        hasMore={Boolean(hasMore)}
        onLoadMore={handleEndReached}
      />
    </>
  );

  if (layout === "page") {
    return <div className="min-h-0 w-full">{list}</div>;
  }

  return <div className="max-h-[80vh] overflow-y-auto">{list}</div>;
};

export default Followers;
