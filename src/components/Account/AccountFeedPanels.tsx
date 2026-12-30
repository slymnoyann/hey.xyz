import { type CSSProperties, useEffect, useRef, useState } from "react";
import { useActiveScrollContainerRef } from "@/context/DetailOverlayScrollRefContext";
import { useProfileKeepAliveVisible } from "@/context/ProfileKeepAliveContext";
import { AccountFeedType } from "@/data/enums";
import { resolveAccountFeedSearchQuery } from "@/helpers/buildAccountFeedPostsRequest";
import { preloadProfileTabPanels } from "@/helpers/preloadTabPanels";
import { profileFeedVirtuaCacheKey } from "@/helpers/profileTabScrollMemory";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import useFeedTabPlace from "@/hooks/useFeedTabPlace";
import { tabPanelEnterFrom, useTabSwipe } from "@/hooks/useTabSwipe";
import { subscribeToAccountFeedTabSwitch } from "@/store/persisted/useAccountFeedTabStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import AccountFeed from "./AccountFeed";

interface AccountFeedPanelsProps {
  address: string;
  feedType: AccountFeedType;
  hadWarmFeedCache?: boolean;
  /** Another tab, reached by swiping instead of the tab bar. */
  onSwipe: (feedType: AccountFeedType) => void;
  searchQuery?: string;
  username: string;
}

/** Same order as the tab bar (FeedType). */
const PROFILE_TAB_TYPES: AccountFeedType[] = [
  AccountFeedType.Feed,
  AccountFeedType.Replies,
  AccountFeedType.Media
];

const INACTIVE_TAB_UNMOUNT_IDLE_MS = 2000;

const AccountFeedPanels = ({
  address,
  feedType,
  hadWarmFeedCache = false,
  onSwipe,
  searchQuery = "",
  username
}: AccountFeedPanelsProps) => {
  const isProfileRouteVisible = useProfileKeepAliveVisible();

  // Keep the active tab mounted; briefly retain visited tabs for instant
  // back-switches, then idle-unmount inactive ones (scroll stays in store).
  const [mountedTypes, setMountedTypes] = useState<Set<AccountFeedType>>(
    () => new Set([feedType])
  );
  // Skip animation on initial profile mount; animate subsequent tab switches.
  const [shownTab, setShownTab] = useState({
    feedType,
    from: "",
    hasSwitched: false
  });

  if (shownTab.feedType !== feedType) {
    setShownTab({
      feedType,
      from: tabPanelEnterFrom(PROFILE_TAB_TYPES, shownTab.feedType, feedType),
      hasSwitched: true
    });
  }

  const { currentAccount } = useAccountStore();
  const scrollRef = useActiveScrollContainerRef();
  const panelRef = useRef<HTMLDivElement>(null);
  useFeedTabPlace({
    // The key AccountFeed gives its list.
    cacheKey: profileFeedVirtuaCacheKey(
      currentAccount?.address ?? "anon",
      address,
      feedType,
      resolveAccountFeedSearchQuery(searchQuery)
    ),
    panelKey: `${feedType}:${resolveAccountFeedSearchQuery(searchQuery)}`,
    panelRef,
    scrollRef,
    subscribeToSwitch: subscribeToAccountFeedTabSwitch
  });
  const tabIndex = PROFILE_TAB_TYPES.indexOf(feedType);
  const swipeHandlers = useTabSwipe({
    nextTab: PROFILE_TAB_TYPES[tabIndex + 1] ?? null,
    onSwipe: (tab) => onSwipe(tab as AccountFeedType),
    panelRef,
    previousTab: PROFILE_TAB_TYPES[tabIndex - 1] ?? null
  });

  useEffect(() => {
    preloadProfileTabPanels();
  }, []);

  useEffect(() => {
    setMountedTypes((previous) => {
      const next = new Set(
        [...previous].filter((type) => type !== AccountFeedType.Replies)
      );

      if (feedType !== AccountFeedType.Replies) {
        next.add(feedType);
      }

      const unchanged =
        next.size === previous.size &&
        [...next].every((type) => previous.has(type));
      return unchanged ? previous : next;
    });
  }, [feedType]);

  useEffect(() => {
    if (!isProfileRouteVisible) {
      return;
    }

    return scheduleIdle(
      () => {
        setMountedTypes(new Set([feedType]));
      },
      { timeoutMs: INACTIVE_TAB_UNMOUNT_IDLE_MS }
    );
  }, [feedType, isProfileRouteVisible]);

  if (
    feedType !== AccountFeedType.Feed &&
    feedType !== AccountFeedType.Replies &&
    feedType !== AccountFeedType.Media
  ) {
    return null;
  }

  return (
    <div {...swipeHandlers}>
      {PROFILE_TAB_TYPES.filter((type) => {
        if (type === AccountFeedType.Replies) {
          return feedType === AccountFeedType.Replies;
        }

        return type === feedType || mountedTypes.has(type);
      }).map((type) => {
        const isActiveTab = type === feedType;

        return (
          <div
            className={
              isActiveTab && shownTab.hasSwitched
                ? "motion-tab-panel-in"
                : undefined
            }
            hidden={!isActiveTab}
            key={type}
            ref={isActiveTab ? panelRef : undefined}
            style={
              {
                "--tab-panel-from": shownTab.from || undefined
              } as CSSProperties
            }
          >
            <AccountFeed
              address={address}
              hadWarmFeedCache={hadWarmFeedCache}
              isRouteVisible={isProfileRouteVisible}
              isTabSelected={isActiveTab}
              searchQuery={searchQuery}
              type={type}
              username={username}
            />
          </div>
        );
      })}
    </div>
  );
};

export default AccountFeedPanels;
