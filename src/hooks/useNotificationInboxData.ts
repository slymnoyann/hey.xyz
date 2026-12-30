import { useApolloClient } from "@apollo/client";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { NotificationFeedType } from "@/data/enums";
import {
  countNotificationTabUnreadCounts,
  EMPTY_NOTIFICATION_TAB_UNREAD_COUNTS,
  type NotificationTabUnreadCounts
} from "@/helpers/notifications/countNotificationTabUnreadCounts";
import { allNotificationsRequest } from "@/helpers/notifications/notificationIndicatorRequest";
import {
  fetchMoreNotificationsWithFilterRetry,
  refreshNotificationsPreservingPagination
} from "@/helpers/notifications/notificationListPipeline";
import { prepareNotificationListItems } from "@/helpers/notifications/prepareNotificationListItems";
import { resolveLastSeenNotificationTimestamp } from "@/helpers/notifications/resolveLastSeenNotificationTimestamp";
import { resolveNotificationsSeenUntil } from "@/helpers/notifications/resolveNotificationsSeenUntil";
import {
  NotificationsDocument,
  type NotificationsQuery,
  useNotificationsQuery
} from "@/indexer/generated";
import { markNotificationIndicatorRefreshed } from "@/store/non-persisted/notifications/useNotificationCoordinatorStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { useNotificationStore } from "@/store/persisted/useNotificationStore";
import type { AnyNotificationFragment } from "@/types/notifications";

export interface NotificationInboxData {
  fetchMore: () => Promise<void>;
  hasMore: boolean;
  loading: boolean;
  /** Not looked at yet: the figure on the bell. */
  newCount: number;
  notifications: AnyNotificationFragment[];
  refetch: () => Promise<unknown>;
  unreadCounts: NotificationTabUnreadCounts;
}

/**
 * Shared by every mounted inbox reader. A reader that mounts late (the mobile
 * bottom bar, a remounted nav link) used to treat its first render as an
 * account change and fetch the inbox again a few seconds after load. Same
 * account and a refresh this recent: the cache is already current.
 */
const INBOX_REFRESH_REUSE_MS = 30_000;
let lastInboxRefresh: { address: string; at: number } | null = null;

const wasInboxRefreshedRecently = (address: string): boolean =>
  lastInboxRefresh !== null &&
  lastInboxRefresh.address === address &&
  Date.now() - lastInboxRefresh.at < INBOX_REFRESH_REUSE_MS;

interface UseNotificationInboxDataOptions {
  /**
   * Off for consumers that would only throw the result away. Every nav-rail
   * link used to subscribe to the inbox (and refetch it on mount) although only
   * the Notifications link draws a badge.
   */
  enabled?: boolean;
}

const useNotificationInboxData = ({
  enabled = true
}: UseNotificationInboxDataOptions = {}): NotificationInboxData => {
  const client = useApolloClient();
  const { currentAccount } = useAccountStore();
  const {
    lastSeenNotificationTimestamps,
    notificationRefreshSignal,
    readNotificationIds,
    seenNotificationTimestamps
  } = useNotificationStore();
  const previousAccountAddressRef = useRef<string | undefined>(undefined);
  const previousRefreshSignalRef = useRef(notificationRefreshSignal);

  const { data, fetchMore, loading, refetch } = useNotificationsQuery({
    fetchPolicy: "cache-first",
    skip: !currentAccount || !enabled,
    variables: { request: allNotificationsRequest }
  });

  useEffect(() => {
    if (!currentAccount || !enabled) {
      previousAccountAddressRef.current = undefined;
      return;
    }

    const accountChanged =
      previousAccountAddressRef.current !== currentAccount.address;
    previousAccountAddressRef.current = currentAccount.address;

    if (accountChanged) {
      previousRefreshSignalRef.current = notificationRefreshSignal;

      if (wasInboxRefreshedRecently(currentAccount.address)) {
        return;
      }

      const refreshedAddress = currentAccount.address;
      // The indicator poller reads the same cache entry: tell it the entry is
      // fresh so its catch-up does not ask the network again a second later.
      void refetch()
        .then(() => {
          lastInboxRefresh = { address: refreshedAddress, at: Date.now() };
          markNotificationIndicatorRefreshed();
        })
        .catch(() => undefined);
      return;
    }

    if (previousRefreshSignalRef.current === notificationRefreshSignal) {
      return;
    }

    previousRefreshSignalRef.current = notificationRefreshSignal;
    void refreshNotificationsPreservingPagination(
      client,
      allNotificationsRequest
    );
  }, [client, currentAccount, enabled, notificationRefreshSignal, refetch]);

  const notifications = useMemo(() => {
    const sourceItems = (data?.notifications?.items ??
      []) as AnyNotificationFragment[];

    return prepareNotificationListItems(
      sourceItems,
      currentAccount?.address,
      NotificationFeedType.All
    );
  }, [currentAccount?.address, data?.notifications?.items]);

  const unreadCounts = useMemo(() => {
    if (!currentAccount || !enabled) {
      return EMPTY_NOTIFICATION_TAB_UNREAD_COUNTS;
    }

    const lastSeenTimestamp = resolveLastSeenNotificationTimestamp(
      lastSeenNotificationTimestamps,
      currentAccount.address
    );
    const readIds = readNotificationIds[currentAccount.address] ?? [];

    return countNotificationTabUnreadCounts(
      notifications,
      lastSeenTimestamp,
      readIds
    );
  }, [
    currentAccount,
    enabled,
    lastSeenNotificationTimestamps,
    notifications,
    readNotificationIds
  ]);

  const newCount = useMemo(() => {
    if (!currentAccount || !enabled) {
      return 0;
    }

    return countNotificationTabUnreadCounts(
      notifications,
      resolveNotificationsSeenUntil(
        { lastSeenNotificationTimestamps, seenNotificationTimestamps },
        currentAccount.address
      ),
      readNotificationIds[currentAccount.address] ?? []
    )[NotificationFeedType.All];
  }, [
    currentAccount,
    enabled,
    lastSeenNotificationTimestamps,
    notifications,
    readNotificationIds,
    seenNotificationTimestamps
  ]);

  const hasMore = Boolean(data?.notifications?.pageInfo?.next);

  const fetchMoreInbox = useCallback(async () => {
    await fetchMoreNotificationsWithFilterRetry({
      feedType: NotificationFeedType.All,
      fetchMore,
      getPage: () => {
        const cached = client.readQuery<NotificationsQuery>({
          query: NotificationsDocument,
          variables: { request: allNotificationsRequest }
        });

        return {
          items: cached?.notifications?.items ?? [],
          nextCursor: cached?.notifications?.pageInfo?.next
        };
      },
      request: allNotificationsRequest,
      viewerAddress: currentAccount?.address
    });
  }, [client, currentAccount?.address, fetchMore]);

  return {
    fetchMore: fetchMoreInbox,
    hasMore,
    loading: loading && !data,
    newCount,
    notifications,
    refetch,
    unreadCounts
  };
};

export default useNotificationInboxData;
