import { useApolloClient } from "@apollo/client";
import { ArrowPathIcon } from "@heroicons/react/24/outline";
import {
  lazy,
  memo,
  type ReactNode,
  Suspense,
  startTransition,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { useNavigationType } from "react-router";
import SuggestedGroupsCarouselPlaceholder from "@/components/Home/SuggestedGroupsCarouselPlaceholder";
import NearScreen from "@/components/Shared/NearScreen";
import FeedLoadMoreFooter from "@/components/Shared/Post/FeedLoadMoreFooter";
import { FeedActiveProvider } from "@/components/Shared/Post/feedActiveContext";
import { FeedItemEstimateProvider } from "@/components/Shared/Post/feedItemEstimateContext";
import { FeedVisiblePostIdsProvider } from "@/components/Shared/Post/feedVisiblePostIdsContext";
import PendingPublicationsSlot, {
  usePendingPublicationsForFeed
} from "@/components/Shared/Post/PendingPublicationsSlot";
import PostsLoading from "@/components/Shared/PostsLoading";
import DailyHpClaimCard from "@/components/Shared/Sidebar/DailyHpClaimCard";
import Button from "@/components/Shared/UI/Button";
import Card from "@/components/Shared/UI/Card";
import EmptyState from "@/components/Shared/UI/EmptyState";
import Spinner from "@/components/Shared/UI/Spinner";
import { BulkPostReactionStatusProvider } from "@/context/BulkPostReactionStatusContext";
import { useActiveScrollContainerRef } from "@/context/DetailOverlayScrollRefContext";
import { StableRouteProvider } from "@/context/StableRouteContext";
import type { HomeFeedType } from "@/data/enums";
import cn from "@/helpers/cn";
import { buildFeedItemsFingerprint } from "@/helpers/feedItemsFingerprint";
import { hasPendingPopFeedScrollAnchor } from "@/helpers/feedScrollAnchor";
import { createFeedVisiblePostIdsStore } from "@/helpers/feedVisiblePostIdsStore";
import {
  getErrorMessageText,
  isTechnicalFetchError
} from "@/helpers/isTechnicalFetchError";
import { optionalImport } from "@/helpers/lazyWithRetry";
import {
  hasFeedTabPlace,
  hasSwitchedFeedTab
} from "@/helpers/navigation/feedTabPlace";
import { warmFeedDestinations } from "@/helpers/navigation/warmFeedDestinations";
import { prefetchLinkUnfurls } from "@/helpers/prefetchLinkUnfurls";
import {
  prefetchPremiumTiers,
  resolveFeedItemPremiumAuthorAddress
} from "@/helpers/prefetchPremiumTiers";
import { prefetchStockCashtags } from "@/helpers/prefetchStockCashtags";
import { refreshStalePostActionStats } from "@/helpers/refetchFeedPostActionStats";
import {
  resolveFeedItemLinkPreviewUrl,
  resolveFeedItemPostContent
} from "@/helpers/resolvePostLinkPreviewUrl";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { markFeedListShown, wasFeedListShown } from "@/helpers/shownFeedLists";
import { FEED_CARD_SQUARE_CLASS } from "@/helpers/surfaceLayers";
import { useVisibilityChange } from "@/hooks/browserHooks";
import useDelayedPending from "@/hooks/useDelayedPending";
import useFeedPopScrollAnchorRestore from "@/hooks/useFeedPopScrollAnchorRestore";
import useFeedPrependScrollStability from "@/hooks/useFeedPrependScrollStability";
import useFeedScrollResetHandler from "@/hooks/useFeedScrollResetHandler";
import useFeedViewportTier from "@/hooks/useFeedViewportTier";
import useFirstLinkPreviews from "@/hooks/useFirstLinkPreviews";
import { useLocale } from "@/hooks/useLocale";
import usePageSettled from "@/hooks/usePageSettled";
import usePostFeedInfiniteScroll from "@/hooks/usePostFeedInfiniteScroll";
import {
  ensurePostViewCounts,
  queuePostViewCounts
} from "@/hooks/usePostViewCount";
import useProgressiveRowCount from "@/hooks/useProgressiveRowCount";
import useRegisterMediaLightboxFeed from "@/hooks/useRegisterMediaLightboxFeed";
import useShouldInjectSidebarIntroCardsInFeed from "@/hooks/useShouldInjectSidebarIntroCardsInFeed";
import { translateErrorMessage } from "@/i18n/translateErrorMessage";
import type { PendingPublicationScope } from "@/store/non-persisted/post/usePendingPublicationsStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface PostFeedProps<T extends { id: string }> {
  items: T[];
  loading?: boolean;
  error?: { message?: string };
  hasMore?: boolean;
  handleEndReached: () => Promise<void>;
  isFetchingMore?: boolean;
  emptyIcon: ReactNode;
  emptyMessage: ReactNode;
  emptyAction?: { label: string; onClick: () => void };
  emptyBelow?: ReactNode;
  errorTitle: string;
  onRetry?: () => void;
  renderItem: (item: T) => ReactNode;
  getBulkReactionPostId?: (item: T) => string;
  virtuaCacheKey?: string;
  homeFeedTab?: HomeFeedType;
  isActive?: boolean;
  hideListUntilLoaded?: boolean;
  caughtUpTitle?: string;
  caughtUpSubtitle?: string | null;
  caughtUpAction?: { label: string; onClick: () => void };
  caughtUpBelow?: ReactNode;
  /** Rendered above the caught-up message (e.g. “show more comments”). */
  beforeCaughtUp?: ReactNode;
  /** When true, show a footer spinner instead of the caught-up message. */
  isCaughtUpPending?: boolean;
  hideListFooter?: boolean;
  flushListTop?: boolean;
  embeddedInProfileShell?: boolean;
  disableItemHeightEstimate?: boolean;
  /** Extra classes on the list Card shell. */
  cardClassName?: string;
  /**
   * Replaces the feed shimmer while the first page loads. Callers whose row
   * layout differs from a post row (e.g. comments) pass a matching skeleton so
   * the loading state does not reflow into the real list.
   */
  loadingPlaceholder?: ReactNode;
  /**
   * After this many successfully rendered (non-null) items that pass
   * `countsTowardInjectSlot`, insert `renderInjectedSlot()` as its own virtua row.
   */
  injectAfterVisibleCount?: number;
  countsTowardInjectSlot?: (item: T) => boolean;
  renderInjectedSlot?: () => ReactNode;
  /**
   * Which of the viewer's just-sent publications this feed shows at the top
   * before the indexer returns them (see usePendingPublicationsStore).
   */
  pendingScope?: PendingPublicationScope;
}

/**
 * Rows past the last visible one whose link previews are fetched ahead. A
 * preview that lands while its card is on screen grows the card from the
 * compact skeleton to the rich cover (~240px) and pushes everything below it;
 * a fast scroll covered the old two-row lookahead before the payload arrived.
 * Eight rows is two to three phone screens. `prefetchLinkUnfurls` caps each
 * call at six URLs and skips warm ones, so this adds few requests.
 */
const FEED_UNFURL_LOOKAHEAD = 8;
/** Previews warmed per appended page (see the appended-page effect). */
const FEED_APPENDED_PAGE_UNFURL_LIMIT = 24;
const FEED_PREMIUM_LOOKAHEAD = 3;
const FEED_INITIAL_PREFETCH = 3;
/** Quiet period before the visible-row snapshot is handed to the whole feed. */
const FEED_VISIBLE_IDS_SETTLE_MS = 200;

/**
 * Home feeds carry their own intro rows instead of relying on each host feed to
 * inject them, so "Join a community", the Google preferred-source prompt and the
 * daily HP claim appear in every home tab — not only in Explore. The right rail
 * covers 1108px and up, so these rows only exist below that width.
 */
const SuggestedGroupsCarousel = lazy(() =>
  optionalImport(() => import("@/components/Home/SuggestedGroupsCarousel"))
);

/**
 * The carousel's chunk graph carries the join flow's web3 code (viem, ~90 KB).
 * Mounted with the feed it loaded alongside the first posts and delayed their
 * paint; it mounts once the page has painted and the reader comes near it,
 * behind its own placeholder.
 */
const DeferredSuggestedGroupsCarousel = memo(() => {
  const isSettled = usePageSettled();

  if (!isSettled) {
    return <SuggestedGroupsCarouselPlaceholder />;
  }

  return (
    <NearScreen
      fallback={<SuggestedGroupsCarouselPlaceholder />}
      id="suggested-groups"
    >
      <Suspense fallback={<SuggestedGroupsCarouselPlaceholder />}>
        <SuggestedGroupsCarousel />
      </Suspense>
    </NearScreen>
  );
});
DeferredSuggestedGroupsCarousel.displayName = "DeferredSuggestedGroupsCarousel";

/**
 * Lazy like the sidebar version: the card pulls premium suggestions and only
 * appears once they resolve, so keeping it out of the feed's first chunk matters.
 */
const SidebarSuggestedAccountsCard = lazy(() =>
  optionalImport(
    () => import("@/components/Shared/Sidebar/SidebarSuggestedAccountsCard")
  )
);

interface HomeFeedIntroRow {
  key: string;
  node: ReactNode;
  /** 1-based row position inside the feed. */
  position: number;
  requiresAccount?: boolean;
}

const buildHomeFeedIntroRows = (
  hasCurrentAccount: boolean
): HomeFeedIntroRow[] => {
  const rows: HomeFeedIntroRow[] = [
    {
      key: "feed-inject-suggested-groups",
      node: <DeferredSuggestedGroupsCarousel />,
      position: 5
    }
  ];

  // Claiming needs a signed-in Lens account.
  if (hasCurrentAccount) {
    rows.push(
      {
        key: "feed-inject-daily-hp",
        node: <DailyHpClaimCard variant="feed" />,
        position: 8
      },
      {
        key: "feed-inject-who-to-follow",
        node: (
          <NearScreen fallback={null} id="who-to-follow">
            <Suspense fallback={null}>
              <SidebarSuggestedAccountsCard variant="feed" />
            </Suspense>
          </NearScreen>
        ),
        position: 10
      }
    );
  }

  return rows;
};

/** False until the app changes route: the first page view has no way back. */
let hasNavigatedSinceLoad = false;

/** Injected rows must not consume a post slot. */
const isInjectedFeedRow = (item: unknown): boolean => {
  if (typeof item !== "object" || item === null) {
    return false;
  }

  const variant = (item as { variant?: unknown }).variant;

  return variant === "sidebarIntro" || variant === "suggestedGroups";
};

/**
 * Rows use this flag only to pause or resume translation. Deferring it lets a
 * navigation paint first and updates the rows right after.
 */
const DeferredFeedActiveProvider = ({
  children,
  isActive
}: {
  children: ReactNode;
  isActive: boolean;
}) => (
  <FeedActiveProvider value={useDeferredValue(isActive)}>
    {children}
  </FeedActiveProvider>
);

const PostFeed = <T extends { id: string }>({
  items,
  loading = false,
  error,
  hasMore,
  handleEndReached,
  isFetchingMore = false,
  emptyIcon,
  emptyMessage,
  emptyAction,
  emptyBelow,
  errorTitle,
  onRetry,
  renderItem,
  getBulkReactionPostId,
  virtuaCacheKey,
  homeFeedTab,
  isActive = true,
  hideListUntilLoaded = false,
  caughtUpTitle,
  caughtUpSubtitle,
  caughtUpAction,
  caughtUpBelow,
  beforeCaughtUp,
  isCaughtUpPending = false,
  hideListFooter = false,
  flushListTop = false,
  embeddedInProfileShell = false,
  disableItemHeightEstimate = false,
  cardClassName,
  loadingPlaceholder,
  injectAfterVisibleCount,
  countsTowardInjectSlot,
  renderInjectedSlot,
  pendingScope
}: PostFeedProps<T>) => {
  const { t } = useLocale();
  const apolloClient = useApolloClient();
  const { currentAccount } = useAccountStore();
  const navigationType = useNavigationType();
  const shouldInjectInFeedCards = useShouldInjectSidebarIntroCardsInFeed();
  const documentVisible = useVisibilityChange();
  const mainColumnScrollRef = useActiveScrollContainerRef();
  const itemsRef = useRef(items);
  itemsRef.current = items;

  // Paint the viewport head in the commit that first has rows, then add rows as
  // the reader gets near them. Back navigation keeps a full list because a
  // pending scroll anchor needs every row to resolve its target. The first
  // entry of a document is also reported as POP, but nothing is behind it.
  if (navigationType !== "POP") {
    hasNavigatedSinceLoad = true;
  }

  const isBackNavigation = navigationType === "POP" && hasNavigatedSinceLoad;
  const wasShown = virtuaCacheKey
    ? wasFeedListShown(virtuaCacheKey)
    : isBackNavigation;
  // Decided when the list mounts: a list kept alive under an overlay still has
  // the rows the reader left, so coming back must not paint all the rest.
  const paintModeRef = useRef<{ isProgressive: boolean; key?: string }>(null);

  if (!paintModeRef.current || paintModeRef.current.key !== virtuaCacheKey) {
    paintModeRef.current = {
      isProgressive:
        !(isBackNavigation && wasShown) &&
        !(
          virtuaCacheKey &&
          (hasPendingPopFeedScrollAnchor(virtuaCacheKey) ||
            hasFeedTabPlace(virtuaCacheKey))
        ),
      key: virtuaCacheKey
    };
  }

  const shouldPaintProgressively = paintModeRef.current.isProgressive;
  const { count: progressiveRowCount, endRef: paintedRowsEndRef } =
    useProgressiveRowCount(shouldPaintProgressively ? items.length : 0, {
      scrollRootRef: mainColumnScrollRef
    });
  const rowBudget = shouldPaintProgressively
    ? progressiveRowCount
    : items.length;
  const hasUnpaintedRows = rowBudget < items.length;

  useEffect(() => {
    if (items.length > 0) {
      warmFeedDestinations();
    }
  }, [items.length]);

  useRegisterMediaLightboxFeed({
    isActive,
    items,
    onNearEnd: () => {
      void handleEndReached();
    },
    sourceId: virtuaCacheKey ?? `post-feed:${homeFeedTab ?? "default"}`
  });

  const feedViewportTier = useFeedViewportTier();
  const itemsFingerprint = useMemo(
    () => buildFeedItemsFingerprint(items),
    [items]
  );
  useFeedPrependScrollStability({
    homeFeedTab,
    isActive,
    items,
    itemsFingerprint,
    mainColumnScrollRef: mainColumnScrollRef ?? { current: null }
  });

  useFeedScrollResetHandler({
    scrollRef: mainColumnScrollRef ?? { current: null },
    virtuaCacheKey
  });

  const [visiblePostIdsStore] = useState(createFeedVisiblePostIdsStore);

  // No dependency list: the scroll container arrives through a context ref, so
  // its element can appear after the first commit. setScrollRoot ignores an
  // unchanged root, making the per-render call an identity check.
  useEffect(() => {
    visiblePostIdsStore.setScrollRoot(mainColumnScrollRef?.current ?? null);
  });

  /**
   * Feed-level consumers (view counts, premium/unfurl prefetch, bulk reaction
   * status) only need a settled snapshot. Subscribing through
   * `useSyncExternalStore` re-rendered every row in the list as soon as a post
   * crossed the viewport edge, so a touch fling spent whole frames rebuilding
   * the feed — most visibly while passing the injected cards. The snapshot now
   * trails the store during movement and settles once changes pause; per-post
   * visibility (translation gating) still updates live through its own
   * subscription.
   */
  const [visiblePostIds, setVisiblePostIds] = useState<ReadonlySet<string>>(
    visiblePostIdsStore.getVisiblePostIds
  );

  useEffect(() => {
    let settleTimer = 0;

    const flush = (): void => {
      settleTimer = 0;
      setVisiblePostIds(visiblePostIdsStore.getVisiblePostIds());
    };

    const scheduleFlush = (): void => {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(flush, FEED_VISIBLE_IDS_SETTLE_MS);
    };

    const unsubscribe = visiblePostIdsStore.subscribe(scheduleFlush);

    return () => {
      unsubscribe();
      window.clearTimeout(settleTimer);
    };
  }, [visiblePostIdsStore]);

  const { loadMoreSentinelRef } = usePostFeedInfiniteScroll({
    handleEndReached,
    hasMore: Boolean(hasMore),
    isLoadingMore: isFetchingMore,
    scrollRootRef: mainColumnScrollRef ?? undefined
  });

  const visibleBulkReactionPostIds = useMemo(() => {
    if (!getBulkReactionPostId || visiblePostIds.size === 0) {
      return [] as string[];
    }

    return [
      ...new Set(
        items
          .filter((item) => visiblePostIds.has(item.id))
          .map(getBulkReactionPostId)
          .filter(Boolean)
      )
    ];
  }, [getBulkReactionPostId, items, visiblePostIds]);

  const visibleBulkReactionFingerprint = useMemo(
    () => visibleBulkReactionPostIds.toSorted().join("\0"),
    [visibleBulkReactionPostIds]
  );

  const visibleActionTargetPostIds = useMemo(() => {
    if (visiblePostIds.size === 0) {
      return [] as string[];
    }

    const ids: string[] = [];
    const seen = new Set<string>();

    for (const item of items) {
      if (!visiblePostIds.has(item.id)) {
        continue;
      }

      const record = item as {
        __typename?: string;
        id: string;
        repostOf?: { id?: string } | null;
      };
      const resolvedId = getBulkReactionPostId
        ? getBulkReactionPostId(item)
        : record.__typename === "Repost" && record.repostOf?.id
          ? record.repostOf.id
          : record.id;

      if (!resolvedId || seen.has(resolvedId)) {
        continue;
      }

      seen.add(resolvedId);
      ids.push(resolvedId);
    }

    return ids;
  }, [getBulkReactionPostId, items, visiblePostIds]);

  useEffect(() => {
    if (
      !isActive ||
      !documentVisible ||
      visibleActionTargetPostIds.length === 0
    ) {
      return;
    }

    ensurePostViewCounts(visibleActionTargetPostIds);

    return scheduleIdle(
      () => {
        void refreshStalePostActionStats(
          apolloClient,
          visibleActionTargetPostIds,
          { includeViews: false }
        ).catch(() => {});
      },
      { delayMs: 180, timeoutMs: 1000 }
    );
  }, [apolloClient, documentVisible, isActive, visibleActionTargetPostIds]);

  // One read for the page that just arrived, not one per screen scrolled.
  useEffect(() => {
    if (!isActive || !documentVisible) {
      return;
    }

    queuePostViewCounts(
      items.map((item) => getBulkReactionPostId?.(item) || item.id)
    );
  }, [documentVisible, getBulkReactionPostId, isActive, items]);

  /**
   * Rows mount only within the progressive row budget, so the rows of an
   * appended page mount just before the reader reaches them. Their link
   * previews started fetching only then and landed while the card was on
   * screen, growing it from the compact skeleton to the rich card (~310px) and
   * pushing everything below — the jump at the end of the guest feed. When a
   * page is appended, its previews are warmed at idle, several screens before
   * the reader gets there, so each card mounts with its payload and paints its
   * final shape. Its cashtags are confirmed at the same time: until they are,
   * a post with a cashtag hides its preview (see prefetchStockCashtags). The
   * first page keeps the short LCP-safe prefetch below.
   */
  const warmedPreviewIdsRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!isActive || items.length === 0) {
      return;
    }

    const warmed = warmedPreviewIdsRef.current;

    if (!warmed) {
      warmedPreviewIdsRef.current = new Set(items.map((item) => item.id));
      return;
    }

    const appended = items.filter((item) => !warmed.has(item.id));

    if (appended.length === 0) {
      return;
    }

    // Marked inside the callback: an effect re-run cancels it, and the rows it
    // never warmed are picked up again by the next run.
    return scheduleIdle(
      () => {
        for (const item of appended) {
          warmed.add(item.id);
        }

        prefetchLinkUnfurls(
          appended.map(resolveFeedItemLinkPreviewUrl),
          undefined,
          FEED_APPENDED_PAGE_UNFURL_LIMIT
        );
        // A cashtag hides the preview until it is confirmed (stock chart or
        // not); confirm them now too, or the preview still lands on screen.
        void prefetchStockCashtags(appended.map(resolveFeedItemPostContent));
      },
      { timeoutMs: 1500 }
    );
  }, [isActive, items]);

  // Visible authors plus a short lookahead — not every loaded row.
  useEffect(() => {
    if (!isActive || !documentVisible || items.length === 0) {
      return;
    }

    if (visiblePostIds.size === 0) {
      prefetchPremiumTiers(
        items
          .slice(0, FEED_INITIAL_PREFETCH)
          .map(resolveFeedItemPremiumAuthorAddress)
      );
      prefetchLinkUnfurls(
        items.slice(0, FEED_INITIAL_PREFETCH).map(resolveFeedItemLinkPreviewUrl)
      );
      return;
    }

    let firstVisibleIndex = -1;
    let lastVisibleIndex = -1;

    for (let index = 0; index < items.length; index++) {
      if (!visiblePostIds.has(items[index].id)) {
        continue;
      }

      if (firstVisibleIndex < 0) {
        firstVisibleIndex = index;
      }

      lastVisibleIndex = index;
    }

    if (firstVisibleIndex < 0) {
      return;
    }

    const unfurlLookaheadEnd = Math.min(
      items.length,
      lastVisibleIndex + FEED_UNFURL_LOOKAHEAD
    );
    const premiumLookaheadEnd = Math.min(
      items.length,
      lastVisibleIndex + FEED_PREMIUM_LOOKAHEAD
    );
    prefetchPremiumTiers(
      items
        .slice(firstVisibleIndex, premiumLookaheadEnd)
        .map(resolveFeedItemPremiumAuthorAddress)
    );
    prefetchLinkUnfurls(
      items
        .slice(firstVisibleIndex, unfurlLookaheadEnd)
        .map(resolveFeedItemLinkPreviewUrl)
    );
  }, [documentVisible, isActive, items, visiblePostIds]);

  useFeedPopScrollAnchorRestore({
    isActive,
    items,
    loading,
    mainColumnScrollRef: mainColumnScrollRef ?? { current: null },
    virtuaCacheKey
  });

  // On the first page view the rows arrive together with everything else.
  // A deferred value lets React build them in short slices under the shimmer
  // that is already there. Later visits and tabs paint their rows at once.
  const hasRows = items.length > 0;
  // This is not `useDeferredValue(hasRows, false)`: inside a Suspense boundary
  // being revealed (the comments of an opened post) React retried that deferred
  // mount over and over and rendered the list 100+ times.
  const [deferredHasRows, setDeferredHasRows] = useState(false);

  useEffect(() => {
    startTransition(() => setDeferredHasRows(hasRows));
  }, [hasRows]);

  const isBuildingFirstRows =
    hasRows &&
    !deferredHasRows &&
    !hasNavigatedSinceLoad &&
    !hasSwitchedFeedTab();
  const isAwaitingPreviews = useFirstLinkPreviews(
    items,
    (hasNavigatedSinceLoad || hasSwitchedFeedTab()) && !wasShown
  );
  const isShowingLoadingShimmer =
    isBuildingFirstRows ||
    isAwaitingPreviews ||
    (loading && (hideListUntilLoaded || items.length === 0));

  useEffect(() => {
    if (virtuaCacheKey && hasRows && !isShowingLoadingShimmer) {
      markFeedListShown(virtuaCacheKey);
    }
  }, [hasRows, isShowingLoadingShimmer, virtuaCacheKey]);

  // Mounting already empty means there is nothing to keep on screen: show the
  // shimmer at once instead of a blank list for the delay budget.
  const showLoadingShimmer = useDelayedPending(
    isShowingLoadingShimmer,
    undefined,
    { immediateOnMount: true }
  );

  const listedPostIds = useMemo(() => {
    const ids = new Set<string>();

    if (!pendingScope) {
      return ids;
    }

    for (const item of items) {
      ids.add(item.id);
      const postId = getBulkReactionPostId?.(item);

      if (postId) {
        ids.add(postId);
      }
    }

    return ids;
  }, [getBulkReactionPostId, items, pendingScope]);

  const pendingEntries = usePendingPublicationsForFeed(
    pendingScope,
    listedPostIds
  );
  const pendingSlot =
    pendingEntries.length > 0 ? (
      <PendingPublicationsSlot
        entries={pendingEntries}
        variant={pendingScope?.type === "comments" ? "comment" : "feed"}
      />
    ) : null;

  if (isShowingLoadingShimmer) {
    if (!showLoadingShimmer) {
      return null;
    }

    if (loadingPlaceholder) {
      return <>{loadingPlaceholder}</>;
    }

    return (
      <PostsLoading
        hideCard={embeddedInProfileShell}
        matchHomeFeed={Boolean(homeFeedTab)}
      />
    );
  }

  if (error) {
    const rawMessage = getErrorMessageText(error);
    const translatedMessage = rawMessage
      ? translateErrorMessage(rawMessage)
      : "";
    const description =
      !rawMessage ||
      isTechnicalFetchError(rawMessage) ||
      isTechnicalFetchError(translatedMessage)
        ? t("common.errors.checkConnection")
        : translatedMessage;
    const showDescription = Boolean(description) && description !== errorTitle;

    return (
      <EmptyState
        className={FEED_CARD_SQUARE_CLASS}
        hideCard={embeddedInProfileShell}
        icon={<ArrowPathIcon className="size-icon-3xl" />}
        message={
          <div className="space-y-3 text-center" role="alert">
            <div className="space-y-1">
              <p className="font-semibold text-text-primary">{errorTitle}</p>
              {showDescription ? <p>{description}</p> : null}
            </div>
            {onRetry ? (
              <Button
                aria-label={t("common.retry")}
                onClick={onRetry}
                size="sm"
                type="button"
                variant="primary"
              >
                {t("common.retry")}
              </Button>
            ) : null}
          </div>
        }
      />
    );
  }

  if (!items.length && pendingSlot) {
    // The viewer's own just-sent publication is the first row; an empty
    // state under it ("no replies yet") would contradict it.
    return (
      <>
        <Card
          className={cn(
            "virtual-divider-list-window border-border-subtle",
            embeddedInProfileShell && flushListTop
              ? "border-0 shadow-none md:border-0 md:shadow-none"
              : "border-y md:border-y md:shadow-none",
            FEED_CARD_SQUARE_CLASS,
            cardClassName
          )}
        >
          {pendingSlot}
        </Card>
        {emptyBelow}
      </>
    );
  }

  if (!items.length) {
    return (
      <>
        <EmptyState
          className={FEED_CARD_SQUARE_CLASS}
          hideCard={Boolean(emptyAction) || Boolean(emptyBelow)}
          icon={emptyIcon}
          message={
            <div className="space-y-3 text-center">
              <div>{emptyMessage}</div>
              {emptyAction ? (
                <Button
                  onClick={emptyAction.onClick}
                  size="sm"
                  variant="primary"
                >
                  {emptyAction.label}
                </Button>
              ) : null}
            </div>
          }
        />
        {emptyBelow}
      </>
    );
  }

  // Virtua drops null/boolean children, which desyncs item indices. Build an
  // explicit non-null list and optionally inject a slot after N visible posts.
  const shouldInjectHomeRows =
    injectAfterVisibleCount == null &&
    Boolean(homeFeedTab) &&
    shouldInjectInFeedCards;

  const homeFeedIntroRows = shouldInjectHomeRows
    ? buildHomeFeedIntroRows(Boolean(currentAccount?.address))
    : [];
  const usedIntroRowKeys = new Set<string>();

  const listItems: ReactNode[] = [];
  let paintedRows = 0;
  let visibleForInjectCount = 0;
  let injectedSlot = false;

  for (const item of items) {
    if (paintedRows >= rowBudget) {
      break;
    }

    const node = renderItem(item);

    if (node == null || typeof node === "boolean") {
      continue;
    }

    paintedRows += 1;
    listItems.push(node);

    if (injectedSlot) {
      continue;
    }

    if (renderInjectedSlot && injectAfterVisibleCount != null) {
      if (countsTowardInjectSlot?.(item) ?? true) {
        visibleForInjectCount += 1;

        if (visibleForInjectCount === injectAfterVisibleCount) {
          listItems.push(
            <div data-feed-inject-slot="" key="feed-inject-slot">
              {renderInjectedSlot()}
            </div>
          );
          injectedSlot = true;
        }
      }

      continue;
    }

    if (homeFeedIntroRows.length === 0 || isInjectedFeedRow(item)) {
      continue;
    }

    // Cards occupy rows too, so keep filling while the next row is reserved for
    // an intro card and then stop.
    let nextRow = homeFeedIntroRows.find(
      (row) =>
        row.position === listItems.length + 1 && !usedIntroRowKeys.has(row.key)
    );

    while (nextRow) {
      usedIntroRowKeys.add(nextRow.key);
      listItems.push(
        <div data-feed-inject-slot="" key={nextRow.key}>
          {nextRow.node}
        </div>
      );

      nextRow = homeFeedIntroRows.find(
        (row) =>
          row.position === listItems.length + 1 &&
          !usedIntroRowKeys.has(row.key)
      );
    }
  }

  const listFooter = hasUnpaintedRows ? (
    <div aria-hidden className="h-px" ref={paintedRowsEndRef} />
  ) : hideListFooter ? null : (
    <>
      {hasMore ? (
        <FeedLoadMoreFooter loadMoreSentinelRef={loadMoreSentinelRef} />
      ) : null}
      {isCaughtUpPending && items.length > 0 ? (
        <div
          aria-busy="true"
          aria-live="polite"
          className="flex justify-center px-5 py-8"
        >
          <Spinner size="sm" />
          <span className="sr-only">{t("home.feed.loadingMore")}</span>
        </div>
      ) : null}
      {beforeCaughtUp}
      {!hasMore && !isCaughtUpPending && items.length > 0 ? (
        <>
          <div
            className={cn(
              "flex flex-col items-center gap-3 px-5 text-center text-sm text-text-secondary",
              caughtUpSubtitle === null ? "py-6" : "py-8"
            )}
          >
            <div className="space-y-1">
              <span
                className={cn(
                  caughtUpSubtitle === null
                    ? "inline-flex items-center gap-3 font-normal text-text-tertiary text-xs"
                    : "block font-medium text-base text-text-primary"
                )}
              >
                {caughtUpSubtitle === null ? (
                  <>
                    <span aria-hidden className="h-px w-6 bg-border-default" />
                    <span>{caughtUpTitle ?? t("home.feed.caughtUpTitle")}</span>
                    <span aria-hidden className="h-px w-6 bg-border-default" />
                  </>
                ) : (
                  (caughtUpTitle ?? t("home.feed.caughtUpTitle"))
                )}
              </span>
              {caughtUpSubtitle === null ? null : (
                <span className="block text-xs opacity-80">
                  {caughtUpSubtitle ?? t("home.feed.caughtUpSubtitle")}
                </span>
              )}
            </div>
            {caughtUpAction ? (
              <Button
                onClick={caughtUpAction.onClick}
                size="sm"
                variant="primary"
              >
                {caughtUpAction.label}
              </Button>
            ) : null}
          </div>
          {caughtUpBelow}
        </>
      ) : null}
    </>
  );

  return (
    <DeferredFeedActiveProvider isActive={isActive}>
      <FeedItemEstimateProvider
        value={disableItemHeightEstimate ? null : feedViewportTier}
      >
        <FeedVisiblePostIdsProvider value={visiblePostIdsStore}>
          <BulkPostReactionStatusProvider
            postIds={visibleBulkReactionPostIds}
            visibleFingerprint={visibleBulkReactionFingerprint}
          >
            <Card
              className={cn(
                embeddedInProfileShell && flushListTop
                  ? // Borderless shell under the profile chrome: no rules, no
                    // shadow, and the square corner is explicit because the
                    // 12px radius scale would otherwise round it.
                    "virtual-divider-list-window border-0 shadow-none md:border-0 md:shadow-none"
                  : cn(
                      // No line down the left on a computer: the tabs and the
                      // composer above have none, and it moved every photo in
                      // the list 1px off theirs.
                      "virtual-divider-list-window border-border-subtle",
                      // The bar or box above already draws the line between them;
                      // `border-t-0` because the card's own `border-y` stays
                      // next to a mere `border-b`, and the line was 2px.
                      flushListTop
                        ? "border-t-0 border-b md:border-b md:shadow-none"
                        : "border-y md:border-y md:shadow-none"
                    ),
                FEED_CARD_SQUARE_CLASS,
                cardClassName
              )}
            >
              <StableRouteProvider>
                {pendingSlot}
                {listItems}
              </StableRouteProvider>
            </Card>
            {listFooter}
          </BulkPostReactionStatusProvider>
        </FeedVisiblePostIdsProvider>
      </FeedItemEstimateProvider>
    </DeferredFeedActiveProvider>
  );
};

export default memo(PostFeed) as typeof PostFeed;
