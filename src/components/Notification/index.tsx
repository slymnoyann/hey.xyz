import { BellIcon } from "@heroicons/react/24/outline";
import {
  useCallback,
  useDeferredValue,
  useMemo,
  useRef,
  useState
} from "react";
import BackButton from "@/components/Shared/BackButton";
import { DoubleCheckIcon } from "@/components/Shared/Icons/DoubleCheckIcon";
import { pageTabPanelClass } from "@/components/Shared/layoutShell";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import NotLoggedIn from "@/components/Shared/NotLoggedIn";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import PullToRefreshIndicator, {
  PullToRefreshSlot
} from "@/components/Shared/PullToRefreshIndicator";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { NotificationFeedType } from "@/data/enums";
import cn from "@/helpers/cn";
import { hapticSuccess } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { clearNotificationAppBadge } from "@/helpers/notificationBadging";
import { getNotificationStableId } from "@/helpers/notifications/notificationFeed";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { useVisibilityChange } from "@/hooks/browserHooks";
import { useLocale } from "@/hooks/useLocale";
import { useNotificationFeedTabFromUrl } from "@/hooks/useNotificationFeedTabFromUrl";
import useNotificationInboxData from "@/hooks/useNotificationInboxData";
import { useNotificationVisit } from "@/hooks/useNotificationVisit";
import usePullToRefresh from "@/hooks/usePullToRefresh";
import { useSetNotificationFeedType } from "@/hooks/useSetNotificationFeedType";
import { useTabPanelEntrance } from "@/hooks/useTabPanelEntrance";
import { useTabSwipe } from "@/hooks/useTabSwipe";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import {
  markAllNotificationsReadWithBroadcast,
  useNotificationStore
} from "@/store/persisted/useNotificationStore";
import FeedType, { NOTIFICATION_TABS } from "./FeedType";
import List from "./List";

interface LoadedUnreadState {
  allLoadedNotificationIds: string[];
  hasUnread: boolean;
  unreadNotificationIds: string[];
}

const Notification = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { incrementNotificationRefreshSignal } = useNotificationStore();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();
  const fallbackPtrRef = useRef<HTMLElement | null>(null);
  const inbox = useNotificationInboxData();
  const unreadCounts = inbox.unreadCounts;
  const [feedType, setFeedTypeState] = useState<NotificationFeedType>(
    NotificationFeedType.All
  );
  const visibleFeedType =
    feedType === NotificationFeedType.Likes
      ? NotificationFeedType.All
      : feedType;
  const deferredFeedType = useDeferredValue(visibleFeedType);
  const setFeedType = useSetNotificationFeedType(
    visibleFeedType,
    setFeedTypeState
  );

  // Sync from URL with local state only — avoid writing search params during render.
  useNotificationFeedTabFromUrl({
    feedType: visibleFeedType,
    setFeedType: setFeedTypeState
  });
  useNotificationVisit(
    currentAccount?.address,
    inbox.notifications,
    useVisibilityChange()
  );

  const panelRef = useRef<HTMLDivElement>(null);
  const tabIndex = NOTIFICATION_TABS.indexOf(visibleFeedType);
  const swipeHandlers = useTabSwipe({
    nextTab: NOTIFICATION_TABS[tabIndex + 1] ?? null,
    onSwipe: (tab) => setFeedType(tab as NotificationFeedType),
    panelRef,
    previousTab: NOTIFICATION_TABS[tabIndex - 1] ?? null
  });
  useTabPanelEntrance(panelRef, NOTIFICATION_TABS, deferredFeedType);

  const [listHasUnread, setListHasUnread] = useState(false);
  const allLoadedNotificationIdsRef = useRef<string[]>([]);
  const loadedUnreadIdsRef = useRef<string[]>([]);

  const handleNotificationTitleClick = useCallback(() => {
    scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
  }, [mainColumnScrollRef]);

  const handleLoadedUnreadChange = useCallback((state: LoadedUnreadState) => {
    allLoadedNotificationIdsRef.current = state.allLoadedNotificationIds;
    loadedUnreadIdsRef.current = state.unreadNotificationIds;
    setListHasUnread(state.hasUnread);
  }, []);

  const hasInboxUnread = useMemo(
    () => Object.values(unreadCounts).some((count) => count > 0),
    [unreadCounts]
  );

  const canMarkAllRead = hasInboxUnread || listHasUnread;

  const { pullDistance, isRefreshing: ptrRefreshing } = usePullToRefresh({
    enabled: Boolean(mainColumnScrollRef),
    onRefresh: () => {
      incrementNotificationRefreshSignal();
    },
    targetRef: mainColumnScrollRef ?? fallbackPtrRef
  });

  const handleMarkAllRead = useCallback(() => {
    if (!currentAccount || !canMarkAllRead) {
      return;
    }

    const inboxNotificationIds = inbox.notifications.flatMap((notification) => {
      const stableId = getNotificationStableId(notification);

      if (!stableId) {
        return [];
      }

      return [stableId];
    });

    const notificationIds = [
      ...new Set([
        ...allLoadedNotificationIdsRef.current,
        ...loadedUnreadIdsRef.current,
        ...inboxNotificationIds
      ])
    ];

    markAllNotificationsReadWithBroadcast(
      currentAccount.address,
      notificationIds
    );
    clearNotificationAppBadge();
    hapticSuccess();
  }, [canMarkAllRead, currentAccount, inbox.notifications]);

  if (!currentAccount) {
    return (
      <NotLoggedIn
        icon={<BellIcon aria-hidden className="size-icon-xl" />}
        pageTitleKey="navbar.notifications"
        pointsKey="guest.walls.notifications.points"
        titleKey="guest.walls.notifications.title"
      />
    );
  }

  return (
    <PageLayoutFeed noIndex title={t("navbar.notifications")}>
      <PullToRefreshSlot>
        <MobileScrollLinkedPageHeader
          endSlot={
            <button
              aria-label={t("notifications.markAllRead")}
              className={cn(
                "-mr-1 inline-flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full font-semibold text-sm text-text-secondary transition-[background-color,color,opacity,transform] duration-200 ease-standard hover:bg-surface-hover hover:text-text-primary active:scale-95 motion-reduce:active:scale-100 sm:mr-0 sm:px-3",
                FOCUS_RING_CLASS,
                // Gone once there is nothing left for it to do.
                !canMarkAllRead && "pointer-events-none scale-75 opacity-0"
              )}
              disabled={!canMarkAllRead}
              onClick={handleMarkAllRead}
              title={t("notifications.markAllRead")}
              type="button"
            >
              <DoubleCheckIcon className="size-icon-lg sm:size-icon-md" />
              <span className="hidden sm:inline">
                {t("notifications.markAllRead")}
              </span>
            </button>
          }
          flatTop
          hideDivider
          icon={<BackButton path="/" />}
          onTitleClick={handleNotificationTitleClick}
          resetKey={visibleFeedType}
          title={t("navbar.notifications")}
          titleAs="h1"
          titleClickAriaLabel={t("post.page.scrollToTop")}
          trailing={
            <FeedType
              feedType={visibleFeedType}
              setFeedType={setFeedType}
              unreadCounts={unreadCounts}
            />
          }
        />
        <div className={pageTabPanelClass(false)} {...swipeHandlers}>
          <PullToRefreshIndicator
            isRefreshing={ptrRefreshing}
            pullDistance={pullDistance}
          />
          <div ref={panelRef}>
            <List
              feedType={deferredFeedType}
              inbox={inbox}
              onLoadedUnreadChange={handleLoadedUnreadChange}
            />
          </div>
        </div>
      </PullToRefreshSlot>
    </PageLayoutFeed>
  );
};

export default Notification;
