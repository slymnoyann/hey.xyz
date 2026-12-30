import { useApolloClient } from "@apollo/client";
import { motion } from "motion/react";
import { useCallback, useEffect } from "react";
import SingleAccount from "@/components/Shared/Account/SingleAccount";
import { RepostIcon } from "@/components/Shared/Icons/RepostIcon";
import ListLoadMoreFooter from "@/components/Shared/ListLoadMoreFooter";
import AccountListShimmer from "@/components/Shared/Shimmer/AccountListShimmer";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import cn from "@/helpers/cn";
import { refetchPostShareReferences } from "@/helpers/refetchPostShareReferences";
import { useLocale } from "@/hooks/useLocale";
import {
  PageSize,
  PostReferenceType,
  useWhoReferencedPostQuery,
  type WhoReferencedPostRequest
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { accountsList } from "@/variants";

interface RepostsProps {
  postId: string;
}

const Reposts = ({ postId }: RepostsProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const client = useApolloClient();

  useEffect(() => {
    if (!postId) {
      return;
    }

    void refetchPostShareReferences(client, postId);
  }, [client, postId]);

  const request: WhoReferencedPostRequest = {
    pageSize: PageSize.Fifty,
    post: postId,
    referenceTypes: [PostReferenceType.RepostOf]
  };

  const { data, error, fetchMore, loading, refetch } =
    useWhoReferencedPostQuery({
      skip: !postId,
      variables: { request }
    });

  const accounts = data?.whoReferencedPost?.items;
  const pageInfo = data?.whoReferencedPost?.pageInfo;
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
          icon={<RepostIcon className="size-icon-3xl" />}
          message={t("shared.modal.reposts.empty")}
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
        title={t("shared.modal.reposts.failedToLoad")}
      />
    );
  }

  return (
    <div className="max-h-[80vh] overflow-y-auto">
      {accounts.map((account, index) => (
        <motion.div
          animate="visible"
          className={cn(
            "divider p-5",
            index === accounts.length - 1 && "border-b-0"
          )}
          initial="hidden"
          key={account.address}
          variants={accountsList}
        >
          <SingleAccount
            account={account}
            hideFollowButton={currentAccount?.address === account.address}
            hideUnfollowButton={currentAccount?.address === account.address}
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

export default Reposts;
