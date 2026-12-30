import { motion } from "motion/react";
import { useCallback } from "react";
import SingleAccount from "@/components/Shared/Account/SingleAccount";
import { LikeIcon } from "@/components/Shared/Icons/LikeIcon";
import ListLoadMoreFooter from "@/components/Shared/ListLoadMoreFooter";
import AccountListShimmer from "@/components/Shared/Shimmer/AccountListShimmer";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";
import {
  PageSize,
  type PostReactionsRequest,
  PostReactionType,
  usePostReactionsQuery
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { accountsList } from "@/variants";

interface LikesProps {
  postId: string;
}

const Likes = ({ postId }: LikesProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();

  const request: PostReactionsRequest = {
    filter: { anyOf: [PostReactionType.Upvote] },
    pageSize: PageSize.Fifty,
    post: postId
  };

  const { data, error, fetchMore, loading, refetch } = usePostReactionsQuery({
    fetchPolicy: "network-only",
    skip: !postId,
    variables: { request }
  });

  const accounts = data?.postReactions?.items;
  const pageInfo = data?.postReactions?.pageInfo;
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

  if (!accounts?.length) {
    return (
      <div className="p-5">
        <EmptyState
          hideCard
          icon={<LikeIcon className="size-icon-3xl" />}
          message={t("shared.modal.likes.empty")}
        />
      </div>
    );
  }

  if (error) {
    return (
      <ErrorMessage
        className="m-5"
        error={error}
        onRetry={refetch}
        title={t("shared.modal.likes.failedToLoad")}
      />
    );
  }

  return (
    <div className="max-h-[80vh] overflow-y-auto">
      {accounts.map((like, index) => (
        <motion.div
          animate="visible"
          className={cn(
            "divider p-5",
            index === accounts.length - 1 && "border-b-0"
          )}
          initial="hidden"
          key={like.account.address}
          variants={accountsList}
        >
          <SingleAccount
            account={like.account}
            hideFollowButton={currentAccount?.address === like.account.address}
            hideUnfollowButton={
              currentAccount?.address === like.account.address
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

export default Likes;
