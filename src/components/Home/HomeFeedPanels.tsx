import { useApolloClient } from "@apollo/client";
import type { CSSProperties, RefObject } from "react";
import {
  lazy,
  memo,
  Suspense,
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { createPortal } from "react-dom";
import HomeFeedAuthGate from "@/components/Home/HomeFeedAuthGate";
import PullToRefreshIndicator from "@/components/Shared/PullToRefreshIndicator";
import { HomeFeedPostsShimmer } from "@/components/Shared/Shimmer/HomePageShimmer";
import { useHomeKeepAliveVisible } from "@/context/HomeKeepAliveContext";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { GroupProfileFeedType, HomeFeedType } from "@/data/enums";
import { bumpVisibleHomeFeedSoftRefresh } from "@/helpers/bumpVisibleHomeFeedSoftRefresh";
import { subscribeCrossTabFeed } from "@/helpers/crossTabFeedBus";
import {
  resumeScrollAnchoring,
  suspendScrollAnchoring
} from "@/helpers/feedHeightAnchor";
import { firstScreenModule } from "@/helpers/firstScreenModules";
import { getNewPostsPillScrollThresholdPx } from "@/helpers/homeFeedNewItems";
import {
  orderHomeFeedTabs,
  parseHomeGroupTabType,
  toHomeGroupTabType
} from "@/helpers/homeGroupFeedTab";
import {
  clearActiveHomeFeedKey,
  setActiveHomeFeedKey
} from "@/helpers/navigation/activeHomeFeedKey";
import { resolveHomeFeedVirtuaCacheKey } from "@/helpers/navigation/captureVisibleFeedAnchor";
import { warmFollowingHomeFeedColdPath } from "@/helpers/prefetchFollowingHomeFeed";
import {
  preloadHomeHighlightsChunk,
  preloadHomeTimelineChunk
} from "@/helpers/prefetchGuestHomeFeed";
import { preloadHomeTabPanels } from "@/helpers/preloadTabPanels";
import { resetHomeFeedScrollToTop } from "@/helpers/resetHomeFeedScrollToTop";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { getFeedScrollStickyBarHeight } from "@/helpers/scroll/feedScrollDom";
import { readStorageForRender } from "@/helpers/ssr/serverStorage";
import useFeedTabPlace from "@/hooks/useFeedTabPlace";
import useHomeKeyboardShortcuts from "@/hooks/useHomeKeyboardShortcuts";
import { useHomePinnedFeedTabs } from "@/hooks/useHomePinnedFeedTabs";
import { useLocale } from "@/hooks/useLocale";
import useMainColumnScrollRaf from "@/hooks/useMainColumnScrollRaf";
import usePullToRefresh from "@/hooks/usePullToRefresh";
import { useSetHomeFeedType } from "@/hooks/useSetHomeFeedType";
import { tabPanelEnterFrom, useTabSwipe } from "@/hooks/useTabSwipe";
import { useComposerRouteFeedStore } from "@/store/non-persisted/composer/useComposerRouteFeedStore";
import { applyHomeFeedSoftRefreshRemote } from "@/store/non-persisted/home/useHomeFeedManualRefreshStore";
import {
  activateNewPostHighlights,
  applyClearHighlightsRemote,
  applyHighlightedPostIdsRemote,
  applyHomeFeedNewItemCountRemote,
  useHomeFeedNewItemsStore
} from "@/store/non-persisted/home/useHomeFeedNewItemsStore";
import {
  homeFeedTabCoordinationStore,
  useHomeFeedTabCoordinationStore
} from "@/store/non-persisted/home/useHomeFeedTabCoordinationStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import {
  subscribeToHomeTabSwitch,
  useHomeTabStore
} from "@/store/persisted/useHomeTabStore";

const Timeline = lazy(() =>
  firstScreenModule("HomeTimeline", preloadHomeTimelineChunk)
);
const HomeHighlights = lazy(() =>
  firstScreenModule("HomeHighlights", preloadHomeHighlightsChunk)
);
const GroupFeed = lazy(() =>
  firstScreenModule("GroupFeed", () => import("@/components/Group/GroupFeed"))
);
const HomePinnedAllPosts = lazy(() =>
  firstScreenModule(
    "HomePinnedAllPosts",
    () => import("@/components/Home/HomePinnedAllPosts")
  )
);

const PTR_HINT_STORAGE_KEY = "hey:home-ptr-hint-dismissed";
/** Long enough to read five words; it lies over the feed meanwhile. */
const PULL_HINT_MS = 3500;

interface HomePullToRefreshProps {
  enabled: boolean;
  onRefresh: () => void;
  targetRef: RefObject<HTMLElement | null>;
}

/**
 * Isolated pull-to-refresh leaf so every `touchmove` pixel only re-renders the
 * compact indicator pill instead of reconciling the entire Home feed tree.
 */
const HomePullToRefresh = memo(
  ({ enabled, onRefresh, targetRef }: HomePullToRefreshProps) => {
    const { isRefreshing, pullDistance } = usePullToRefresh({
      enabled,
      onRefresh,
      targetRef
    });

    return (
      <PullToRefreshIndicator
        isRefreshing={isRefreshing}
        pullDistance={pullDistance}
      />
    );
  }
);

const HomeFeedPanels = () => {
  const { t } = useLocale();
  const isHomeVisible = useHomeKeepAliveVisible();
  const apolloClient = useApolloClient();
  const { currentAccount } = useAccountStore();
  const { setRouteComposerFeed } = useComposerRouteFeedStore();
  const { feedType, activeGroupAddress, setActiveGroupAddress } =
    useHomeTabStore();
  const pinnedGroups = useHomePinnedFeedTabs();
  const setHomeFeedType = useSetHomeFeedType();
  const { highlightsHeadSnapshot, highlightsListUpdated, loadingByTab } =
    useHomeFeedTabCoordinationStore();
  const isGroupFeedActive = Boolean(activeGroupAddress);
  const panelActiveKey = activeGroupAddress
    ? toHomeGroupTabType(activeGroupAddress)
    : feedType;
  const activePinnedGroup = useMemo(
    () =>
      pinnedGroups.find((group) => group.address === activeGroupAddress) ??
      null,
    [activeGroupAddress, pinnedGroups]
  );
  const isActiveTabLoading = isGroupFeedActive
    ? false
    : (loadingByTab[feedType] ?? false);
  const activeHomeVirtuaCacheKey = useMemo(
    () =>
      resolveHomeFeedVirtuaCacheKey({
        activeGroupAddress,
        feedType,
        groupFeedAddress:
          activePinnedGroup?.kind === "group"
            ? activePinnedGroup.feedAddress
            : null
      }),
    [activeGroupAddress, activePinnedGroup, feedType]
  );
  // Same order as the tab bar (HomeFeedHeader).
  const swipeTabOrder = useMemo(() => {
    const allPostsGroup = pinnedGroups.find(
      (group) => group.kind === "all-posts"
    );

    return orderHomeFeedTabs<string>({
      allPosts: allPostsGroup
        ? toHomeGroupTabType(allPostsGroup.address)
        : null,
      discover: HomeFeedType.HIGHLIGHTS,
      following: currentAccount ? HomeFeedType.FOLLOWING : null,
      groups: pinnedGroups
        .filter((group) => group.kind !== "all-posts")
        .map((group) => toHomeGroupTabType(group.address)),
      isLoggedIn: Boolean(currentAccount)
    });
  }, [currentAccount, pinnedGroups]);

  const formatNewItemsLabel = (count: number, capped: boolean): string => {
    if (capped) {
      return t("home.newPostsCapped");
    }

    if (count >= 100) {
      return t("home.newPostsMax");
    }

    if (count === 1) {
      return t("home.newPostsSingular");
    }

    return t("home.newPostsPlural").replace("{count}", String(count));
  };

  const { newItemCountByTab, newItemCountCappedByTab } =
    useHomeFeedNewItemsStore();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();
  const isHomeLayerVisible = useHomeKeepAliveVisible();

  // Covered by a post or profile, the feed still changes height underneath
  // (rows are skipped while out of view). Native anchoring would keep moving
  // scrollTop for a reader who cannot see it, and the back-navigation restore
  // then lands off by that much. The feed is not on screen, so nothing visible
  // changes by holding anchoring off until it is again.
  useLayoutEffect(() => {
    const colEl = mainColumnScrollRef?.current;

    if (!colEl) {
      return;
    }

    if (isHomeLayerVisible) {
      resumeScrollAnchoring(colEl, "home-covered");
    } else {
      suspendScrollAnchoring(colEl, "home-covered");
    }
  }, [isHomeLayerVisible, mainColumnScrollRef]);

  const [isScrolledBelowPillThreshold, setIsScrolledBelowPillThreshold] =
    useState(false);
  const [stickyBarHeight, setStickyBarHeight] = useState(57);
  const showPillRef = useRef(false);
  const [showPullHint, setShowPullHint] = useState(
    () => !readStorageForRender(PTR_HINT_STORAGE_KEY)
  );

  useEffect(() => {
    if (!activeGroupAddress && feedType === HomeFeedType.ALL_POSTS) {
      setHomeFeedType(HomeFeedType.HIGHLIGHTS);
    }
  }, [activeGroupAddress, feedType, setHomeFeedType]);

  const isMember = Boolean(currentAccount);

  useEffect(() => {
    preloadHomeTabPanels({ isMember });
  }, [isMember]);

  // Warm Following on tab switch — not on Home mount while Highlights scans.
  useEffect(() => {
    if (feedType === HomeFeedType.FOLLOWING) {
      warmFollowingHomeFeedColdPath(apolloClient, currentAccount?.address);
    }
  }, [apolloClient, currentAccount?.address, feedType]);

  // After Highlights has first content, idle-warm the Following tab.
  useEffect(() => {
    if (!currentAccount?.address || feedType !== HomeFeedType.HIGHLIGHTS) {
      return;
    }

    if (!highlightsHeadSnapshot) {
      return;
    }

    return scheduleIdle(
      () => {
        warmFollowingHomeFeedColdPath(apolloClient, currentAccount.address);
      },
      { delayMs: 4000, timeoutMs: 2000 }
    );
  }, [apolloClient, currentAccount?.address, feedType, highlightsHeadSnapshot]);

  useLayoutEffect(() => {
    if (!activeHomeVirtuaCacheKey) {
      return;
    }

    setActiveHomeFeedKey(activeHomeVirtuaCacheKey);

    return () => {
      clearActiveHomeFeedKey(activeHomeVirtuaCacheKey);
    };
  }, [activeHomeVirtuaCacheKey]);

  useHomeKeyboardShortcuts();

  const fallbackPtrRef = useRef<HTMLElement | null>(null);
  const handlePullRefresh = useCallback(() => {
    bumpVisibleHomeFeedSoftRefresh({
      activeGroupAddress,
      feedType,
      groupFeedAddress:
        activePinnedGroup?.kind === "group"
          ? activePinnedGroup.feedAddress
          : null
    });
    try {
      umami.track("home_pull_to_refresh", {
        tab: activeGroupAddress
          ? toHomeGroupTabType(activeGroupAddress)
          : feedType
      });
    } catch {
      //
    }
  }, [activeGroupAddress, activePinnedGroup, feedType]);

  useEffect(() => {
    if (!showPullHint) {
      return;
    }

    const timeout = window.setTimeout(() => {
      localStorage.setItem(PTR_HINT_STORAGE_KEY, "1");
      setShowPullHint(false);
    }, PULL_HINT_MS);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [showPullHint]);

  useEffect(() => {
    const colEl = mainColumnScrollRef?.current;
    if (!colEl) {
      setStickyBarHeight(0);
      return;
    }

    const syncStickyBarHeight = (): void => {
      if (!showPillRef.current) {
        return;
      }

      const nextHeight = getFeedScrollStickyBarHeight(colEl);
      setStickyBarHeight((prev) => (prev === nextHeight ? prev : nextHeight));
    };

    syncStickyBarHeight();

    const stickyBar = colEl.querySelector("[data-sticky-feed-bar]");
    const resizeObserver =
      stickyBar && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(syncStickyBarHeight)
        : null;

    if (stickyBar && resizeObserver) {
      resizeObserver.observe(stickyBar);
    }

    window.addEventListener("resize", syncStickyBarHeight);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", syncStickyBarHeight);
    };
  }, [mainColumnScrollRef]);

  const syncScrollThreshold = useCallback(
    (scrollTop: number): void => {
      const colEl = mainColumnScrollRef?.current;

      if (!colEl) {
        setIsScrolledBelowPillThreshold(false);
        return;
      }

      const belowThreshold = scrollTop > getNewPostsPillScrollThresholdPx();

      setIsScrolledBelowPillThreshold((prev) =>
        prev === belowThreshold ? prev : belowThreshold
      );

      // Only the pill uses this height. Measuring on every frame re-rendered
      // the whole feed shell while the header was sliding.
      if (showPillRef.current) {
        setStickyBarHeight(getFeedScrollStickyBarHeight(colEl));
      }
    },
    [mainColumnScrollRef]
  );

  useMainColumnScrollRaf(
    mainColumnScrollRef ?? { current: null },
    syncScrollThreshold,
    mainColumnScrollRef != null
  );

  useEffect(() => {
    const colEl = mainColumnScrollRef?.current;

    if (colEl) {
      syncScrollThreshold(colEl.scrollTop);
    }

    const handleResize = (): void => {
      const element = mainColumnScrollRef?.current;

      if (element) {
        syncScrollThreshold(element.scrollTop);
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [feedType, mainColumnScrollRef, syncScrollThreshold]);

  useEffect(() => {
    return subscribeCrossTabFeed((message) => {
      if (message.type === "soft-refresh") {
        applyHomeFeedSoftRefreshRemote(message.tab, {
          preserveScroll: message.preserveScroll
        });
        return;
      }
      if (message.type === "new-items") {
        applyHomeFeedNewItemCountRemote(message.tab, {
          capped: message.capped,
          count: message.count,
          postIds: message.postIds
        });
        return;
      }
      if (message.type === "highlight-new-items") {
        applyHighlightedPostIdsRemote(message.tab, message.postIds);
        return;
      }
      if (message.type === "clear-highlights") {
        applyClearHighlightsRemote(message.tab);
      }
    });
  }, []);

  useEffect(() => {
    if (!activeGroupAddress) {
      return;
    }

    if (!activePinnedGroup) {
      setActiveGroupAddress(null);
    }
  }, [activeGroupAddress, activePinnedGroup, setActiveGroupAddress]);

  useLayoutEffect(() => {
    if (activePinnedGroup?.kind !== "group") {
      return undefined;
    }

    setRouteComposerFeed(
      activePinnedGroup.feedAddress,
      activePinnedGroup.address
    );

    return () => {
      setRouteComposerFeed(undefined);
    };
  }, [activePinnedGroup, setRouteComposerFeed]);

  const handleSwipe = (nextTab: string): void => {
    try {
      umami.track("home_swipe_tab_switch", {
        from: panelActiveKey,
        to: nextTab
      });
    } catch {
      //
    }
    startTransition(() => {
      const groupAddress = parseHomeGroupTabType(nextTab);
      if (groupAddress) {
        setActiveGroupAddress(groupAddress);
        return;
      }

      setHomeFeedType(nextTab as HomeFeedType);
    });
  };

  const handlePillClick = (): void => {
    const colEl = mainColumnScrollRef?.current ?? null;
    resetHomeFeedScrollToTop(feedType, colEl, activeHomeVirtuaCacheKey);
    setIsScrolledBelowPillThreshold(false);

    if (feedType === HomeFeedType.HIGHLIGHTS) {
      homeFeedTabCoordinationStore.getState().clearHighlightsListUpdated();
    } else {
      activateNewPostHighlights(feedType);
    }

    requestAnimationFrame(() => {
      bumpVisibleHomeFeedSoftRefresh({
        activeGroupAddress,
        feedType,
        groupFeedAddress:
          activePinnedGroup?.kind === "group"
            ? activePinnedGroup.feedAddress
            : null
      });
    });
    try {
      umami.track("home_new_items_pill", { tab: feedType });
    } catch {
      //
    }
  };

  const newCount = newItemCountByTab[feedType] ?? 0;
  const isCountCapped = newItemCountCappedByTab[feedType] ?? false;
  const newItemsLabel = formatNewItemsLabel(newCount, isCountCapped);
  const highlightsUpdatedLabel = t("home.highlightsListUpdated");
  const showHighlightsUpdatedPill =
    !isGroupFeedActive &&
    feedType === HomeFeedType.HIGHLIGHTS &&
    highlightsListUpdated &&
    isScrolledBelowPillThreshold;
  const showNewPostsPill =
    !isGroupFeedActive &&
    feedType !== HomeFeedType.HIGHLIGHTS &&
    newCount > 0 &&
    isScrolledBelowPillThreshold;
  const showPill = showHighlightsUpdatedPill || showNewPostsPill;

  useLayoutEffect(() => {
    showPillRef.current = showPill;

    if (showPill) {
      setStickyBarHeight(
        getFeedScrollStickyBarHeight(mainColumnScrollRef?.current ?? null)
      );
    }
  }, [mainColumnScrollRef, showPill]);

  const pillLabel = showHighlightsUpdatedPill
    ? highlightsUpdatedLabel
    : newItemsLabel;
  // Never animate the first paint; only later tab switches settle in. Decided
  // while rendering: an effect drew the first new tab twice.
  const [shownPanel, setShownPanel] = useState({
    from: "",
    hasSwitched: false,
    key: panelActiveKey
  });

  if (shownPanel.key !== panelActiveKey) {
    setShownPanel({
      from: tabPanelEnterFrom(swipeTabOrder, shownPanel.key, panelActiveKey),
      hasSwitched: true,
      key: panelActiveKey
    });
  }

  const hasSwitchedPanel = shownPanel.hasSwitched;
  const panelRef = useRef<HTMLDivElement>(null);
  useFeedTabPlace({
    cacheKey: activeHomeVirtuaCacheKey,
    panelKey: panelActiveKey,
    panelRef,
    scrollRef: mainColumnScrollRef,
    subscribeToSwitch: subscribeToHomeTabSwitch
  });
  const tabIndex = swipeTabOrder.indexOf(panelActiveKey);
  const swipeHandlers = useTabSwipe({
    nextTab: swipeTabOrder[tabIndex + 1] ?? null,
    onSwipe: handleSwipe,
    panelRef,
    previousTab: swipeTabOrder[tabIndex - 1] ?? null
  });

  return (
    <div
      className="relative"
      data-home-feed-panel-active={panelActiveKey}
      {...swipeHandlers}
    >
      {/* Where notices appear, off the feed: in the flow it pushed the first
          post 38px below where the server view had painted it, and over the top
          of the list it covered that post's author. In the body, because the
          layer's `contain` would hold a fixed element inside the feed. */}
      {showPullHint && typeof document !== "undefined"
        ? createPortal(
            <div
              aria-live="polite"
              className="motion-fade-in pointer-events-none fixed inset-x-0 z-sticky flex justify-center px-4 md:hidden"
              style={{ bottom: "var(--hey-toast-offset-bottom)" }}
            >
              <span className="rounded-full border border-border-default bg-surface-chrome px-3 py-1.5 text-center text-text-secondary text-xs">
                {t("home.feed.pullToRefreshHint")}
              </span>
            </div>,
            document.body
          )
        : null}
      <HomePullToRefresh
        enabled={
          isHomeVisible && Boolean(mainColumnScrollRef) && !isActiveTabLoading
        }
        onRefresh={handlePullRefresh}
        targetRef={mainColumnScrollRef ?? fallbackPtrRef}
      />
      <output aria-live="polite" className="sr-only">
        {showPill ? pillLabel : ""}
      </output>
      {showPill ? (
        <div
          className="sticky z-sticky-pill mb-2 flex justify-center"
          style={{ top: stickyBarHeight }}
        >
          <button
            aria-label={
              showHighlightsUpdatedPill
                ? t("home.highlightsListUpdatedShowAria")
                : t("home.newPostsShowAria").replace("{label}", pillLabel)
            }
            className="min-h-9 rounded-full bg-brand-600 px-2.5 font-semibold text-white text-xs shadow-card transition-colors duration-150 ease-standard hover:bg-brand-700 sm:min-h-11 sm:px-4 sm:text-sm"
            onClick={handlePillClick}
            type="button"
          >
            ↑ {pillLabel}
          </button>
        </div>
      ) : null}
      <div
        className={hasSwitchedPanel ? "motion-tab-panel-in" : undefined}
        key={hasSwitchedPanel ? panelActiveKey : "initial-home-panel"}
        ref={panelRef}
        style={
          { "--tab-panel-from": shownPanel.from || undefined } as CSSProperties
        }
      >
        {isGroupFeedActive && activePinnedGroup?.kind === "all-posts" ? (
          <Suspense fallback={<HomeFeedPostsShimmer />}>
            <HomePinnedAllPosts />
          </Suspense>
        ) : null}
        {isGroupFeedActive && activePinnedGroup?.kind === "group" ? (
          <Suspense fallback={<HomeFeedPostsShimmer />}>
            <GroupFeed
              feed={activePinnedGroup.feedAddress}
              groupAddress={activePinnedGroup.address}
              isActive={isHomeVisible}
              key={activePinnedGroup.feedAddress}
              type={GroupProfileFeedType.Feed}
            />
          </Suspense>
        ) : null}
        {!isGroupFeedActive && feedType === HomeFeedType.FOLLOWING ? (
          currentAccount ? (
            <Suspense fallback={<HomeFeedPostsShimmer />}>
              <Timeline />
            </Suspense>
          ) : (
            <HomeFeedAuthGate
              messageKey="home.feed.guestFollowingMessage"
              titleKey="home.feed.guestFollowingTitle"
            />
          )
        ) : null}
        {!isGroupFeedActive && feedType === HomeFeedType.HIGHLIGHTS ? (
          <Suspense fallback={<HomeFeedPostsShimmer />}>
            <HomeHighlights />
          </Suspense>
        ) : null}
      </div>
    </div>
  );
};

export default HomeFeedPanels;
