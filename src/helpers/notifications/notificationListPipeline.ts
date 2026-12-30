import type { ApolloClient } from "@apollo/client";
import { NotificationFeedType } from "@/data/enums";
import { mergeNotificationItemsAfterHeadRefresh } from "@/helpers/notifications/mergeNotificationItemsAfterHeadRefresh";
import {
  NOTIFICATION_SPARSE_TAB_MAX_EMPTY_PAGES,
  NOTIFICATION_SPARSE_TAB_MAX_PREFETCH_PAGES,
  NOTIFICATION_SPARSE_TAB_MIN_VISIBLE_ITEMS
} from "@/helpers/notifications/notificationIndicatorRequest";
import {
  countPreparedNotificationListItems,
  isSparseNotificationFeedType
} from "@/helpers/notifications/prepareNotificationListItems";
import {
  type NotificationRequest,
  NotificationsDocument,
  type NotificationsQuery,
  type NotificationsQueryVariables
} from "@/indexer/generated";
import type { AnyNotificationFragment } from "@/types/notifications";

const MAX_FILTER_EMPTY_NOTIFICATION_PAGES = 5;

const countVisibleNotificationsFromSourceItems = (
  items: readonly unknown[],
  viewerAddress?: string,
  feedType: NotificationFeedType = NotificationFeedType.All
): number => countPreparedNotificationListItems(items, viewerAddress, feedType);

const writeNotificationsQueryItems = (
  client: ApolloClient<unknown>,
  variables: NotificationsQueryVariables,
  baseData: NotificationsQuery,
  items: AnyNotificationFragment[],
  nextCursor: string | null | undefined
): void => {
  client.writeQuery<NotificationsQuery>({
    data: {
      ...baseData,
      notifications: {
        ...baseData.notifications,
        items,
        pageInfo: {
          ...baseData.notifications.pageInfo,
          next: nextCursor ?? null
        }
      }
    },
    query: NotificationsDocument,
    variables
  });
};

export const refreshNotificationsPreservingPagination = async (
  client: ApolloClient<unknown>,
  request: NotificationRequest
): Promise<void> => {
  const variables: NotificationsQueryVariables = { request };
  const existing = client.readQuery<NotificationsQuery>({
    query: NotificationsDocument,
    variables
  });

  const { data: incomingData } = await client.query<NotificationsQuery>({
    fetchPolicy: "network-only",
    query: NotificationsDocument,
    variables
  });

  if (!incomingData?.notifications) {
    return;
  }

  const existingItems = (existing?.notifications?.items ??
    []) as AnyNotificationFragment[];
  const incomingItems = (incomingData.notifications.items ??
    []) as AnyNotificationFragment[];
  const mergedItems = mergeNotificationItemsAfterHeadRefresh(
    incomingItems,
    existingItems
  );

  const existingNext = existing?.notifications?.pageInfo?.next;
  const incomingNext = incomingData.notifications.pageInfo?.next;
  const hasOlderCachedPages =
    existingItems.length > incomingItems.length ||
    Boolean(existingNext && existingNext !== incomingNext);
  const preservedNext = hasOlderCachedPages
    ? (existingNext ?? incomingNext)
    : (incomingNext ?? existingNext);

  writeNotificationsQueryItems(
    client,
    variables,
    incomingData,
    mergedItems,
    preservedNext
  );
};

interface NotificationListPageSnapshot {
  items: readonly unknown[];
  nextCursor?: string | null;
}

interface FetchMoreNotificationsWithFilterRetryOptions {
  feedType?: NotificationFeedType;
  fetchMore: (options: {
    variables: NotificationsQueryVariables;
  }) => Promise<{ data?: NotificationsQuery }>;
  getPage: () => NotificationListPageSnapshot | null;
  maxEmptyPages?: number;
  request: NotificationRequest;
  viewerAddress?: string;
}

export const fetchMoreNotificationsWithFilterRetry = async (
  options: FetchMoreNotificationsWithFilterRetryOptions
): Promise<void> => {
  const feedType = options.feedType ?? NotificationFeedType.All;
  const maxEmptyPages =
    options.maxEmptyPages ??
    (isSparseNotificationFeedType(feedType)
      ? NOTIFICATION_SPARSE_TAB_MAX_EMPTY_PAGES
      : MAX_FILTER_EMPTY_NOTIFICATION_PAGES);
  let emptyPagesFetched = 0;

  while (emptyPagesFetched < maxEmptyPages) {
    const page = options.getPage();
    const nextCursor = page?.nextCursor;

    if (!nextCursor) {
      return;
    }

    const visibleBefore = countVisibleNotificationsFromSourceItems(
      page?.items ?? [],
      options.viewerAddress,
      feedType
    );

    const result = await options.fetchMore({
      variables: {
        request: {
          ...options.request,
          cursor: nextCursor
        }
      }
    });

    const nextItems = result.data?.notifications?.items ?? page?.items ?? [];
    const visibleAfter = countVisibleNotificationsFromSourceItems(
      nextItems,
      options.viewerAddress,
      feedType
    );

    if (visibleAfter > visibleBefore) {
      return;
    }

    if (!result.data?.notifications?.pageInfo?.next) {
      return;
    }

    emptyPagesFetched += 1;
  }
};

interface EnsureMinVisibleNotificationsOptions {
  feedType: NotificationFeedType;
  fetchMore: (options: {
    variables: NotificationsQueryVariables;
  }) => Promise<{ data?: NotificationsQuery }>;
  getPage: () => NotificationListPageSnapshot | null;
  maxPages?: number;
  minVisible?: number;
  request: NotificationRequest;
  viewerAddress?: string;
}

export const ensureMinVisibleNotifications = async (
  options: EnsureMinVisibleNotificationsOptions
): Promise<void> => {
  const minVisible =
    options.minVisible ?? NOTIFICATION_SPARSE_TAB_MIN_VISIBLE_ITEMS;
  const maxPages =
    options.maxPages ?? NOTIFICATION_SPARSE_TAB_MAX_PREFETCH_PAGES;
  let pagesFetched = 0;

  while (pagesFetched < maxPages) {
    const page = options.getPage();
    const visible = countVisibleNotificationsFromSourceItems(
      page?.items ?? [],
      options.viewerAddress,
      options.feedType
    );

    if (visible >= minVisible) {
      return;
    }

    if (!page?.nextCursor) {
      return;
    }

    const visibleBefore = visible;

    await options.fetchMore({
      variables: {
        request: {
          ...options.request,
          cursor: page.nextCursor
        }
      }
    });

    pagesFetched += 1;

    const pageAfter = options.getPage();
    const visibleAfter = countVisibleNotificationsFromSourceItems(
      pageAfter?.items ?? [],
      options.viewerAddress,
      options.feedType
    );

    if (visibleAfter <= visibleBefore && !pageAfter?.nextCursor) {
      return;
    }
  }
};
