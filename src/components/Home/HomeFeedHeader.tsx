import { useApolloClient } from "@apollo/client";
import type { ReactNode } from "react";
import { memo, useCallback, useEffect } from "react";
import { STICKY_COLUMN_HEADER_ROW_CLASS } from "@/components/Shared/layoutShell";
import MobileTopBar from "@/components/Shared/Navbar/MobileTopBar";
import TabsFeedHeader from "@/components/Shared/UI/TabsFeedHeader";
import TabUnreadCountBadge from "@/components/Shared/UI/TabUnreadCountBadge";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { HomeFeedType } from "@/data/enums";
import { bumpVisibleHomeFeedSoftRefresh } from "@/helpers/bumpVisibleHomeFeedSoftRefresh";
import cn from "@/helpers/cn";
import {
  formatPinnedGroupTabLabel,
  orderHomeFeedTabs,
  parseHomeGroupTabType,
  toHomeGroupTabType
} from "@/helpers/homeGroupFeedTab";
import { getActiveHomeFeedKey } from "@/helpers/navigation/activeHomeFeedKey";
import { warmFollowingHomeFeedColdPath } from "@/helpers/prefetchFollowingHomeFeed";
import { resetHomeFeedScrollToTop } from "@/helpers/resetHomeFeedScrollToTop";
import { runStickyTabReTap } from "@/helpers/runStickyTabReTap";
import { warmPinnedHomeTab } from "@/helpers/warmPinnedHomeTab";
import { useHomePinnedFeedTabs } from "@/hooks/useHomePinnedFeedTabs";
import useIsMobileViewport from "@/hooks/useIsMobileViewport";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";
import { useHomeFeedNewItemsStore } from "@/store/non-persisted/home/useHomeFeedNewItemsStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { useHomeTabStore } from "@/store/persisted/useHomeTabStore";
import HomePinnedGroupsButton from "./HomePinnedGroupsButton";

const TAB_DEFINITIONS: {
  nameKey: TranslationKey;
  type: HomeFeedType;
}[] = [
  {
    nameKey: "home.feed.following",
    type: HomeFeedType.FOLLOWING
  },
  {
    nameKey: "home.feed.highlights",
    type: HomeFeedType.HIGHLIGHTS
  }
];

const HomeFeedHeader = () => {
  const { t } = useLocale();
  const apolloClient = useApolloClient();
  const { currentAccount } = useAccountStore();
  const { feedType, setFeedType, activeGroupAddress, setActiveGroupAddress } =
    useHomeTabStore();
  const pinnedGroups = useHomePinnedFeedTabs();
  const { newItemCountByTab } = useHomeFeedNewItemsStore();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();
  const isMobileViewport = useIsMobileViewport();

  const handleTabIntent = useCallback(
    (type: string) => {
      if (type === HomeFeedType.FOLLOWING) {
        warmFollowingHomeFeedColdPath(apolloClient, currentAccount?.address);
        return;
      }

      const pinnedTab = pinnedGroups.find(
        (group) => toHomeGroupTabType(group.address) === type
      );

      if (pinnedTab) {
        warmPinnedHomeTab(apolloClient, pinnedTab);
      }
    },
    [apolloClient, currentAccount?.address, pinnedGroups]
  );

  // A remembered Following tab cannot outlive the session that had one, or a
  // guest would land on a tab the bar no longer shows.
  useEffect(() => {
    if (!currentAccount && feedType === HomeFeedType.FOLLOWING) {
      setFeedType(HomeFeedType.HIGHLIGHTS);
    }
  }, [currentAccount, feedType, setFeedType]);

  const activeTab = activeGroupAddress
    ? toHomeGroupTabType(activeGroupAddress)
    : feedType;

  const buildSuffix = (tab: HomeFeedType): ReactNode => {
    const count = newItemCountByTab[tab] ?? 0;
    if (!activeGroupAddress && tab !== feedType && count > 0) {
      return (
        <span title={t("home.feed.newPostsAvailable")}>
          <TabUnreadCountBadge count={count} />
        </span>
      );
    }

    return null;
  };

  const builtInTab = (type: HomeFeedType) => {
    const definition = TAB_DEFINITIONS.find((tab) => tab.type === type);

    return definition
      ? { name: t(definition.nameKey), suffix: buildSuffix(type), type }
      : null;
  };
  const pinnedTab = (group: (typeof pinnedGroups)[number]) => ({
    name: formatPinnedGroupTabLabel(group.name),
    suffix: null as ReactNode,
    type: toHomeGroupTabType(group.address)
  });
  const allPostsGroup = pinnedGroups.find(
    (group) => group.kind === "all-posts"
  );

  const tabs = orderHomeFeedTabs({
    allPosts: allPostsGroup ? pinnedTab(allPostsGroup) : null,
    discover: builtInTab(HomeFeedType.HIGHLIGHTS) ?? {
      name: t("home.feed.highlights"),
      suffix: null,
      type: HomeFeedType.HIGHLIGHTS
    },
    following: currentAccount ? builtInTab(HomeFeedType.FOLLOWING) : null,
    groups: pinnedGroups
      .filter((group) => group.kind !== "all-posts")
      .map(pinnedTab),
    isLoggedIn: Boolean(currentAccount)
  });

  const handleSetActive = (type: string): void => {
    const groupAddress = parseHomeGroupTabType(type);

    if (groupAddress) {
      if (activeGroupAddress === groupAddress) {
        handleSamePinnedTabActivate();
        return;
      }

      setActiveGroupAddress(groupAddress);
      return;
    }

    const nextType = type as HomeFeedType;

    if (!activeGroupAddress && nextType === feedType) {
      handleSameBuiltInTabActivate(nextType);
      return;
    }

    setFeedType(nextType);
  };

  const handleSamePinnedTabActivate = (): void => {
    const colEl = mainColumnScrollRef?.current ?? null;
    const pinned = pinnedGroups.find(
      (group) => group.address === activeGroupAddress
    );
    const tabKey = activeGroupAddress
      ? toHomeGroupTabType(activeGroupAddress)
      : "pinned";

    runStickyTabReTap({
      onScrollToTop: () => {
        try {
          umami.track("home_feed_scroll_to_top", { tab: tabKey });
        } catch {
          //
        }

        resetHomeFeedScrollToTop(feedType, colEl, getActiveHomeFeedKey());
      },
      onSoftRefresh: () => {
        try {
          umami.track("home_feed_manual_refresh", { tab: tabKey });
        } catch {
          //
        }

        bumpVisibleHomeFeedSoftRefresh({
          activeGroupAddress,
          feedType,
          groupFeedAddress: pinned?.kind === "group" ? pinned.feedAddress : null
        });
      },
      scrollElement: colEl
    });
  };

  const handleSameBuiltInTabActivate = (tab: HomeFeedType): void => {
    const colEl = mainColumnScrollRef?.current ?? null;

    runStickyTabReTap({
      onScrollToTop: () => {
        try {
          umami.track("home_feed_scroll_to_top", { tab });
        } catch {
          //
        }

        resetHomeFeedScrollToTop(tab, colEl);
      },
      onSoftRefresh: () => {
        try {
          umami.track("home_feed_manual_refresh", { tab });
        } catch {
          //
        }

        bumpVisibleHomeFeedSoftRefresh({
          activeGroupAddress: null,
          feedType: tab
        });
      },
      scrollElement: colEl
    });
  };

  const trailingSlot = currentAccount ? (
    <div className="flex h-full shrink-0 items-stretch">
      <HomePinnedGroupsButton className="size-full w-10 max-w-full" />
    </div>
  ) : null;

  return (
    <>
      {/*
        The title row belongs to the page and scrolls away with it; only the
        tabs stay. It used to stick as well, hidden behind the tabs, and near
        the top of the page they lay half over the logo.
      */}
      <h1 className="sr-only">{t("common.meta.defaultTitle")}</h1>
      <div className="border-border-default border-b bg-surface-chrome md:hidden">
        <MobileTopBar />
      </div>
      <div
        className={cn(
          "sticky top-0 z-sticky w-full min-w-0 overflow-x-clip",
          // Opaque chrome, not glass: posts pass underneath.
          "border-border-default border-b bg-surface-chrome shadow-sticky",
          STICKY_COLUMN_HEADER_ROW_CLASS
        )}
        data-sticky-feed-bar
      >
        <TabsFeedHeader
          active={activeTab}
          ariaLabel={t("home.feed.tabsAriaLabel")}
          className={cn(
            "mb-0 w-full min-w-0 scroll-px-3 px-1.5 sm:scroll-px-5 sm:px-3",
            STICKY_COLUMN_HEADER_ROW_CLASS
          )}
          disableUnderlineLayoutAnimation={isMobileViewport}
          flexFillTabs
          layout="scroll"
          layoutId="home_tab"
          onTabIntent={handleTabIntent}
          setActive={handleSetActive}
          showScrollFade
          size="base"
          tabs={tabs}
          trailingAlwaysVisible={Boolean(currentAccount)}
          trailingSlot={trailingSlot}
        />
      </div>
    </>
  );
};

export default memo(HomeFeedHeader);
