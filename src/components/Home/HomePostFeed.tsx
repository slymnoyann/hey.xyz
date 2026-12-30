import { memo, type ReactNode, useCallback, useMemo } from "react";
import PostFeed from "@/components/Shared/Post/PostFeed";
import { useHomeKeepAliveVisible } from "@/context/HomeKeepAliveContext";
import { HomeFeedType } from "@/data/enums";
import { buildHomeFeedCacheKey } from "@/helpers/homeFeedCacheKey";
import { bumpHomeFeedSoftRefresh } from "@/store/non-persisted/home/useHomeFeedManualRefreshStore";
import type { PendingPublicationScope } from "@/store/non-persisted/post/usePendingPublicationsStore";

/** The viewer's just-sent posts show at the top of these tabs right away. */
const HOME_PENDING_SCOPE: PendingPublicationScope = { type: "home" };

const HOME_FEED_KIND_TO_TAB: Record<string, HomeFeedType> = {
  "all-posts": HomeFeedType.ALL_POSTS,
  "all-posts-sg": HomeFeedType.ALL_POSTS,
  "all-posts-sg-v2": HomeFeedType.ALL_POSTS,
  "all-posts-sg-v3": HomeFeedType.ALL_POSTS,
  "all-posts-sg-v4": HomeFeedType.ALL_POSTS,
  following: HomeFeedType.FOLLOWING,
  "following-sg": HomeFeedType.FOLLOWING,
  "for-you": HomeFeedType.ALL_POSTS,
  highlights: HomeFeedType.HIGHLIGHTS,
  "highlights-sg": HomeFeedType.HIGHLIGHTS
};

const resolveHomeFeedBulkReactionPostId = (row: {
  id: string;
  variant?: string;
  post?: { id: string };
  primary?: { id: string };
  timelineItem?: { primary?: { id: string } };
}): string => {
  if (row.variant === "sidebarIntro" || row.variant === "suggestedGroups") {
    return row.id;
  }

  if (row.variant === "collapsedReposts") {
    return row.timelineItem?.primary?.id ?? row.id;
  }

  if (row.variant === "collapsedDuplicateContent") {
    return row.primary?.id ?? row.id;
  }

  if (row.variant === "post") {
    return row.post?.id ?? row.id;
  }

  // TimelineItemFragment rows
  if (row.primary?.id) {
    return row.primary.id;
  }

  return row.id;
};

interface HomePostFeedProps<T extends { id: string }> {
  items: T[];
  kind: string;
  loading?: boolean;
  error?: { message?: string };
  hasMore?: boolean;
  handleEndReached: () => Promise<void>;
  isFetchingMore?: boolean;
  emptyIcon: ReactNode;
  emptyMessage: ReactNode;
  emptyAction?: { label: string; onClick: () => void };
  emptyBelow?: ReactNode;
  caughtUpAction?: { label: string; onClick: () => void };
  caughtUpBelow?: ReactNode;
  isCaughtUpPending?: boolean;
  errorTitle: string;
  renderItem: (item: T) => ReactNode;
  flushListTop?: boolean;
  hideListFooter?: boolean;
  hideListUntilLoaded?: boolean;
  injectAfterVisibleCount?: number;
  countsTowardInjectSlot?: (item: T) => boolean;
  renderInjectedSlot?: () => ReactNode;
}

const HomePostFeed = <T extends { id: string }>({
  items,
  kind,
  loading = false,
  error,
  hasMore,
  handleEndReached,
  isFetchingMore = false,
  emptyIcon,
  emptyMessage,
  emptyAction,
  emptyBelow,
  caughtUpAction,
  caughtUpBelow,
  isCaughtUpPending = false,
  errorTitle,
  renderItem,
  flushListTop = false,
  hideListFooter = false,
  hideListUntilLoaded = false,
  injectAfterVisibleCount,
  countsTowardInjectSlot,
  renderInjectedSlot
}: HomePostFeedProps<T>) => {
  const isHomeVisible = useHomeKeepAliveVisible();
  const virtuaCacheKey = useMemo(() => buildHomeFeedCacheKey(kind), [kind]);
  const homeFeedTab = HOME_FEED_KIND_TO_TAB[kind];
  const handleRetry = useCallback(() => {
    if (!homeFeedTab) {
      return;
    }

    bumpHomeFeedSoftRefresh(homeFeedTab, { preserveScroll: false });
  }, [homeFeedTab]);

  const getBulkReactionPostId = useCallback(
    (row: T) => resolveHomeFeedBulkReactionPostId(row),
    []
  );

  return (
    <PostFeed
      caughtUpAction={caughtUpAction}
      caughtUpBelow={caughtUpBelow}
      countsTowardInjectSlot={countsTowardInjectSlot}
      emptyAction={emptyAction}
      emptyBelow={emptyBelow}
      emptyIcon={emptyIcon}
      emptyMessage={emptyMessage}
      error={error}
      errorTitle={errorTitle}
      flushListTop={flushListTop}
      getBulkReactionPostId={getBulkReactionPostId}
      handleEndReached={handleEndReached}
      hasMore={hasMore}
      hideListFooter={hideListFooter}
      hideListUntilLoaded={hideListUntilLoaded}
      homeFeedTab={homeFeedTab}
      injectAfterVisibleCount={injectAfterVisibleCount}
      isActive={isHomeVisible}
      isCaughtUpPending={isCaughtUpPending}
      isFetchingMore={isFetchingMore}
      items={items}
      loading={loading}
      onRetry={homeFeedTab ? handleRetry : undefined}
      pendingScope={homeFeedTab ? HOME_PENDING_SCOPE : undefined}
      renderInjectedSlot={renderInjectedSlot}
      renderItem={renderItem}
      virtuaCacheKey={virtuaCacheKey}
    />
  );
};

export default memo(HomePostFeed) as typeof HomePostFeed;
