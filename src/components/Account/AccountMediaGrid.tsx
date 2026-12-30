import type { ApolloError } from "@apollo/client";
import { PhotoIcon } from "@heroicons/react/24/outline";
import { memo, type ReactNode, type RefCallback } from "react";
import AccountMediaGridCell from "@/components/Account/AccountMediaGridCell";
import FeedLoadMoreFooter from "@/components/Shared/Post/FeedLoadMoreFooter";
import PullToRefreshIndicator from "@/components/Shared/PullToRefreshIndicator";
import MediaGridShimmer from "@/components/Shared/Shimmer/MediaGridShimmer";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import Spinner from "@/components/Shared/UI/Spinner";
import type { AnyPostFragment } from "@/indexer/generated";

interface AccountMediaGridProps {
  emptyMessage: ReactNode;
  error: ApolloError | undefined;
  errorTitle: string;
  feedItems: readonly AnyPostFragment[];
  isFetchingMore: boolean;
  loadMoreSentinelRef: RefCallback<HTMLDivElement>;
  loading: boolean;
  pullDistance: number;
  ptrRefreshing: boolean;
}

const AccountMediaGrid = ({
  emptyMessage,
  error,
  errorTitle,
  feedItems,
  isFetchingMore,
  loadMoreSentinelRef,
  loading,
  pullDistance,
  ptrRefreshing
}: AccountMediaGridProps) => (
  <div className="relative">
    <PullToRefreshIndicator
      isRefreshing={ptrRefreshing}
      pullDistance={pullDistance}
    />
    {loading ? <MediaGridShimmer /> : null}
    {error ? <ErrorMessage error={error} title={errorTitle} /> : null}
    {!loading && !error && feedItems.length === 0 ? (
      <EmptyState
        hideCard
        icon={<PhotoIcon className="size-icon-3xl" />}
        message={emptyMessage}
      />
    ) : null}
    {feedItems.length > 0 ? (
      <>
        <div className="grid grid-cols-3 gap-0.5 overflow-hidden [overflow-anchor:none]">
          {feedItems.map((post, index) => (
            <AccountMediaGridCell
              key={post.id}
              post={post}
              priority={index < 6}
            />
          ))}
        </div>
        <FeedLoadMoreFooter loadMoreSentinelRef={loadMoreSentinelRef} />
        {isFetchingMore ? (
          <div className="flex justify-center py-4">
            <Spinner size="sm" />
          </div>
        ) : null}
      </>
    ) : null}
  </div>
);

export default memo(AccountMediaGrid);
