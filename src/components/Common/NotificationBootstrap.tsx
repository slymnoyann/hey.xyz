import { useApolloClient } from "@apollo/client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { subscribeCrossTabNotification } from "@/helpers/crossTabNotificationBus";
import {
  getNotificationUnreadSnapshot,
  type NotificationUnreadSnapshot
} from "@/helpers/notifications/getNotificationUnreadSnapshot";
import {
  allNotificationsRequest,
  NOTIFICATION_INDICATOR_POLL_MS,
  NOTIFICATION_INDICATOR_POLL_ON_PAGE_MS
} from "@/helpers/notifications/notificationIndicatorRequest";
import { requestNotificationChime } from "@/helpers/notifications/playNotificationChime";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { useDocumentVisibility } from "@/hooks/useDocumentVisibility";
import {
  NotificationsDocument,
  type NotificationsQuery,
  useNotificationsQuery
} from "@/indexer/generated";
import {
  markNotificationIndicatorRefreshed,
  shouldSkipNotificationIndicatorPoll,
  useNotificationCoordinatorStore
} from "@/store/non-persisted/notifications/useNotificationCoordinatorStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import {
  applyMarkAllNotificationsReadRemote,
  applyNotificationsSeenRemote,
  markNotificationReadRemote
} from "@/store/persisted/useNotificationStore";
import type { AnyNotificationFragment } from "@/types/notifications";

const EMPTY_UNREAD_SNAPSHOT: NotificationUnreadSnapshot = {
  newestUnreadAtMs: 0,
  unreadCount: 0
};

const NotificationBootstrap = () => {
  const client = useApolloClient();
  const { pathname } = useLocation();
  const { currentAccount } = useAccountStore();
  const currentAccountAddress = currentAccount?.address;
  const isNotificationsPageOpen = pathname === "/notifications";
  const isDocumentVisible = useDocumentVisibility();
  const { setNotificationsPageOpen } = useNotificationCoordinatorStore();
  const [canRunIndicator, setCanRunIndicator] = useState(false);
  const refreshIndicatorRef = useRef<() => Promise<void>>(async () => {});
  const previousUnreadSnapshotRef = useRef<NotificationUnreadSnapshot | null>(
    null
  );
  const isNotificationsPageOpenRef = useRef(isNotificationsPageOpen);

  isNotificationsPageOpenRef.current = isNotificationsPageOpen;

  useEffect(() => {
    previousUnreadSnapshotRef.current = null;
  }, [currentAccountAddress]);

  useEffect(() => {
    setCanRunIndicator(false);

    if (!currentAccountAddress) {
      return;
    }

    return scheduleIdle(
      () => {
        setCanRunIndicator(true);
      },
      { timeoutMs: 1500 }
    );
  }, [currentAccountAddress]);

  const { refetch } = useNotificationsQuery({
    // Reads the shared cache on mount: the nav badge's inbox refresh has
    // usually just filled it, and a network-only mount asked again ~1 s later.
    // The polls below still go to the network through `refetch`, which updates
    // the same cache entry the badge reads.
    fetchPolicy: "cache-first",
    skip: !currentAccount || !canRunIndicator,
    variables: {
      request: allNotificationsRequest
    }
  });

  useEffect(() => {
    setNotificationsPageOpen(isNotificationsPageOpen);
  }, [isNotificationsPageOpen, setNotificationsPageOpen]);

  const readUnreadSnapshot = useCallback((): NotificationUnreadSnapshot => {
    if (!currentAccountAddress) {
      return EMPTY_UNREAD_SNAPSHOT;
    }

    try {
      const cached = client.readQuery<NotificationsQuery>({
        query: NotificationsDocument,
        variables: { request: allNotificationsRequest }
      });
      const sourceItems = (cached?.notifications?.items ??
        []) as AnyNotificationFragment[];

      return getNotificationUnreadSnapshot(sourceItems, currentAccountAddress);
    } catch {
      return EMPTY_UNREAD_SNAPSHOT;
    }
  }, [client, currentAccountAddress]);

  const refreshIndicator = useCallback(async () => {
    if (!currentAccount || !canRunIndicator || !isDocumentVisible) {
      return;
    }

    const isFresh = shouldSkipNotificationIndicatorPoll();

    // Fresh data with a baseline already taken: nothing to do, as before.
    if (isFresh && previousUnreadSnapshotRef.current !== null) {
      return;
    }

    try {
      // The first check of a mount still runs when the cache was refreshed a
      // moment ago (by the badge's inbox read): it compares the cached list
      // against an empty baseline so unread that arrived while away still
      // chimes once, without fetching the same page a second time.
      if (!isFresh) {
        await refetch();
        markNotificationIndicatorRefreshed();
      }

      const nextSnapshot = readUnreadSnapshot();
      // First soft check in this mount compares against empty so existing
      // unread (arrived while away) can still trigger a chime once.
      const previousSnapshot =
        previousUnreadSnapshotRef.current ?? EMPTY_UNREAD_SNAPSHOT;

      const hasNewUnread =
        nextSnapshot.unreadCount > previousSnapshot.unreadCount ||
        nextSnapshot.newestUnreadAtMs > previousSnapshot.newestUnreadAtMs;

      previousUnreadSnapshotRef.current = nextSnapshot;

      if (!hasNewUnread || isNotificationsPageOpenRef.current) {
        return;
      }

      await requestNotificationChime();
    } catch {
      // Soft background poll — ignore transient failures.
    }
  }, [
    canRunIndicator,
    currentAccount,
    isDocumentVisible,
    readUnreadSnapshot,
    refetch
  ]);

  refreshIndicatorRef.current = refreshIndicator;

  useEffect(() => {
    return subscribeCrossTabNotification((message) => {
      if (message.type === "seen") {
        applyNotificationsSeenRemote(message.address, message.timestamp);
        return;
      }

      if (message.type === "mark-all-read") {
        applyMarkAllNotificationsReadRemote(
          message.address,
          message.timestamp,
          message.notificationIds ?? []
        );
        return;
      }

      if (message.type === "mark-read") {
        markNotificationReadRemote(message.address, message.notificationId);
        return;
      }

      if (message.type === "indicator-refresh") {
        void refreshIndicatorRef.current();
      }
    });
  }, []);

  useEffect(() => {
    if (!currentAccount || !canRunIndicator || !isDocumentVisible) {
      return;
    }

    const pollMs = isNotificationsPageOpen
      ? NOTIFICATION_INDICATOR_POLL_ON_PAGE_MS
      : NOTIFICATION_INDICATOR_POLL_MS;

    const intervalId = window.setInterval(() => {
      void refreshIndicatorRef.current();
    }, pollMs);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [
    canRunIndicator,
    currentAccount,
    isDocumentVisible,
    isNotificationsPageOpen
  ]);

  useEffect(() => {
    if (!isDocumentVisible || !currentAccount || !canRunIndicator) {
      return;
    }

    // Soft catch-up when the tab becomes visible / indicator becomes ready.
    void refreshIndicatorRef.current();
  }, [canRunIndicator, currentAccount, isDocumentVisible]);

  return null;
};

export default NotificationBootstrap;
