import { motion } from "motion/react";
import { useCallback } from "react";
import SingleAccount from "@/components/Shared/Account/SingleAccount";
import { PollIcon } from "@/components/Shared/Icons/PollIcon";
import ListLoadMoreFooter from "@/components/Shared/ListLoadMoreFooter";
import AccountListShimmer from "@/components/Shared/Shimmer/AccountListShimmer";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import { CONTRACTS } from "@/data/contracts";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";
import {
  PageSize,
  useWhoExecutedActionOnPostQuery,
  type WhoExecutedActionOnPostRequest
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { accountsList } from "@/variants";

interface PollVotersProps {
  postId: string;
}

const PollVoters = ({ postId }: PollVotersProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();

  const request: WhoExecutedActionOnPostRequest = {
    filter: { anyOf: [{ address: CONTRACTS.pollVoteAction }] },
    pageSize: PageSize.Fifty,
    post: postId
  };

  const { data, error, fetchMore, loading } = useWhoExecutedActionOnPostQuery({
    fetchPolicy: "network-only",
    skip: !postId,
    variables: { request }
  });

  const accounts = data?.whoExecutedActionOnPost?.items;
  const pageInfo = data?.whoExecutedActionOnPost?.pageInfo;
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
          icon={<PollIcon className="size-icon-3xl" />}
          message={t("post.poll.votersEmpty")}
        />
      </div>
    );
  }

  if (error) {
    return (
      <ErrorMessage
        className="m-5"
        error={error}
        title={t("post.poll.votersFailed")}
      />
    );
  }

  return (
    <div className="max-h-[80vh] overflow-y-auto">
      {accounts.map((action, index) => (
        <motion.div
          animate="visible"
          className={cn(
            "divider p-5",
            index === accounts.length - 1 && "border-b-0"
          )}
          initial="hidden"
          key={action.account.address}
          variants={accountsList}
        >
          <SingleAccount
            account={action.account}
            hideFollowButton={
              currentAccount?.address === action.account.address
            }
            hideUnfollowButton={
              currentAccount?.address === action.account.address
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

export default PollVoters;
