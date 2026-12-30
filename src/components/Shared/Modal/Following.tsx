import { UsersIcon } from "@heroicons/react/24/outline";
import { useCallback } from "react";
import SingleAccount from "@/components/Shared/Account/SingleAccount";
import ListLoadMoreFooter from "@/components/Shared/ListLoadMoreFooter";
import AccountListShimmer from "@/components/Shared/Shimmer/AccountListShimmer";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";
import type { FollowingRequest } from "@/indexer/generated";
import { PageSize, useFollowingQuery } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface FollowingProps {
  username: string;
  address: string;
  /** Modal keeps an inner scrollport; page uses the main column scroll. */
  layout?: "modal" | "page";
}

const Following = ({ username, address, layout = "modal" }: FollowingProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();

  const request: FollowingRequest = {
    account: address,
    pageSize: PageSize.Fifty
  };

  const { data, error, fetchMore, loading, refetch } = useFollowingQuery({
    skip: !address,
    variables: { request }
  });

  const followings = data?.following?.items;
  const pageInfo = data?.following?.pageInfo;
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
        title={t("shared.followers.failedToLoadFollowing")}
      />
    );
  }

  if (!followings?.length) {
    return (
      <EmptyState
        hideCard
        icon={<UsersIcon className="size-icon-3xl" />}
        message={
          <div>
            <span className="mr-1 font-bold">@{username}</span>
            <span>{t("account.followersModal.followingEmpty")}</span>
          </div>
        }
      />
    );
  }

  const list = (
    <>
      {followings.map((following, index) => (
        <div
          className={cn(
            "divider px-4 py-3.5 sm:p-5",
            index === followings.length - 1 && "border-b-0"
          )}
          key={following.following.address}
        >
          <SingleAccount
            account={following.following}
            hideFollowButton={
              currentAccount?.address === following.following.address
            }
            hideUnfollowButton={
              currentAccount?.address === following.following.address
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

export default Following;
