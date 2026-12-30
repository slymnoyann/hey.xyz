import { useApolloClient } from "@apollo/client";
import { BellIcon } from "@heroicons/react/24/outline";
import type { MouseEvent } from "react";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import NotificationFollowersModal from "@/components/Notification/NotificationFollowersModal";
import NotificationListRow from "@/components/Notification/NotificationListRow";
import { NOTIFICATION_HEADING_CLASS } from "@/components/Notification/notificationSurface";
import ListLoadMoreFooter from "@/components/Shared/ListLoadMoreFooter";
import Button from "@/components/Shared/UI/Button";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { NotificationFeedType } from "@/data/enums";
import cn from "@/helpers/cn";
import { groupByTimeline } from "@/helpers/datetime/timelineSection";
import { getNotificationTimestamp } from "@/helpers/getNotificationTimestamp";
import isNotificationUnread from "@/helpers/notifications/isNotificationUnread";
import {
  buildNotificationFeedRows,
  getEmptyNotificationMessageKey,
  getNotificationStableId
} from "@/helpers/notifications/notificationFeed";
import {
  allNotificationsRequest,
  notificationFilter
} from "@/helpers/notifications/notificationIndicatorRequest";
import {
  ensureMinVisibleNotifications,
  fetchMoreNotificationsWithFilterRetry,
  refreshNotificationsPreservingPagination
} from "@/helpers/notifications/notificationListPipeline";
import {
  isSparseNotificationFeedType,
  prepareNotificationListItems
} from "@/helpers/notifications/prepareNotificationListItems";
import { resolveLastSeenNotificationTimestamp } from "@/helpers/notifications/resolveLastSeenNotificationTimestamp";
import { prefetchNavigationTarget } from "@/helpers/prefetchNavigationTarget";
import { resolveNotificationInteraction } from "@/helpers/resolveNotificationInteraction";
import safeStartViewTransition from "@/helpers/safeStartViewTransition";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import useIsMobileViewport from "@/hooks/useIsMobileViewport";
import { useLocale } from "@/hooks/useLocale";
import useMainColumnScrollLock from "@/hooks/useMainColumnScrollLock";
import type { NotificationInboxData } from "@/hooks/useNotificationInboxData";
import {
  type NotificationRequest,
  NotificationsDocument,
  type NotificationsQuery,
  NotificationType,
  useNotificationsQuery
} from "@/indexer/generated";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import {
  markNotificationReadWithBroadcast,
  useNotificationStore
} from "@/store/persisted/useNotificationStore";
import type { AccountLike } from "@/types/lensFragments";
import type { AnyNotificationFragment } from "@/types/notifications";
import NotificationShimmer from "./Shimmer";

interface LoadedUnreadState {
  allLoadedNotificationIds: string[];
  hasUnread: boolean;
  unreadNotificationIds: string[];
}

interface ListProps {
  feedType: NotificationFeedType;
  inbox?: NotificationInboxData;
  onLoadedUnreadChange?: (state: LoadedUnreadState) => void;
}

const createNotificationRequest = (
  notificationTypes: NotificationType[]
): NotificationRequest => ({
  filter: {
    ...notificationFilter,
    notificationTypes
  }
});

const List = ({ feedType, inbox, onLoadedUnreadChange }: ListProps) => {
  const { openComposeModal } = useNewPostModalStore();
  const { locale, t } = useLocale();
  const apolloClient = useApolloClient();
  const navigate = useNavigate();
  const isMobile = useIsMobileViewport();
  const {
    notificationRefreshSignal,
    lastSeenNotificationTimestamps,
    readNotificationIds: readNotificationIdsByAccount
  } = useNotificationStore();
  const { currentAccount } = useAccountStore();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();
  const isAllFeed = feedType === NotificationFeedType.All;
  const hoverPrefetchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const hoverPrefetchedHrefsRef = useRef(new Set<string>());
  const previousAccountAddressRef = useRef<string | undefined>(undefined);
  const previousRefreshSignalRef = useRef(notificationRefreshSignal);
  const [followersModalAccounts, setFollowersModalAccounts] = useState<
    AccountLike[] | null
  >(null);

  const cancelHoverPrefetch = useCallback(() => {
    if (hoverPrefetchTimeoutRef.current) {
      clearTimeout(hoverPrefetchTimeoutRef.current);
      hoverPrefetchTimeoutRef.current = null;
    }
  }, []);

  const handleNotificationRowPointerEnter = useCallback(
    (href: string | null) => {
      if (!href || isMobile) {
        return;
      }

      cancelHoverPrefetch();
      hoverPrefetchTimeoutRef.current = setTimeout(() => {
        if (hoverPrefetchedHrefsRef.current.has(href)) {
          return;
        }

        hoverPrefetchedHrefsRef.current.add(href);
        prefetchNavigationTarget(apolloClient, href);
      }, 120);
    },
    [apolloClient, cancelHoverPrefetch, isMobile]
  );

  const handleNotificationRowPointerDown = useCallback(
    (href: string | null) => {
      cancelHoverPrefetch();
      prefetchNavigationTarget(apolloClient, href);
    },
    [apolloClient, cancelHoverPrefetch]
  );

  const handleOpen = useCallback(
    (event: MouseEvent<HTMLElement>, notification: AnyNotificationFragment) => {
      if (currentAccount) {
        markNotificationReadWithBroadcast(
          currentAccount.address,
          getNotificationStableId(notification)
        );
      }

      const interaction = resolveNotificationInteraction(notification);

      if (interaction?.type === "followers-modal") {
        setFollowersModalAccounts(interaction.accounts);
        return;
      }

      // A new tab, a new window: the browser knows what to do with a link.
      if (
        !interaction ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      event.preventDefault();
      safeStartViewTransition(() => navigate(interaction.href));
    },
    [currentAccount, navigate]
  );

  const filteredNotificationTypes = useMemo(() => {
    switch (feedType) {
      case NotificationFeedType.Mentions:
        return [NotificationType.Mentioned];
      case NotificationFeedType.Comments:
        return [NotificationType.Commented];
      case NotificationFeedType.Likes:
        return [NotificationType.Reacted];
      case NotificationFeedType.Tips:
      case NotificationFeedType.PostActions:
        return [
          NotificationType.ExecutedPostAction,
          NotificationType.ExecutedAccountAction
        ];
      default:
        return;
    }
  }, [feedType]);

  const filteredRequest = useMemo(
    () =>
      filteredNotificationTypes
        ? createNotificationRequest(filteredNotificationTypes)
        : undefined,
    [filteredNotificationTypes]
  );

  const usesSharedInbox = isAllFeed && Boolean(inbox);

  const {
    data: filteredData,
    error: filteredError,
    fetchMore: fetchMoreFiltered,
    loading: filteredLoading,
    refetch: refetchFiltered
  } = useNotificationsQuery({
    fetchPolicy: "cache-first",
    skip: isAllFeed || !filteredRequest,
    variables: {
      request: filteredRequest ?? allNotificationsRequest
    }
  });

  const {
    data: allData,
    error: allError,
    fetchMore: fetchMoreAll,
    loading: allLoading,
    refetch: refetchAll
  } = useNotificationsQuery({
    fetchPolicy: "cache-first",
    skip: !isAllFeed || Boolean(inbox),
    variables: { request: allNotificationsRequest }
  });

  useEffect(() => {
    if (usesSharedInbox) {
      return;
    }

    if (!currentAccount) {
      previousAccountAddressRef.current = undefined;
      return;
    }

    const accountChanged =
      previousAccountAddressRef.current !== currentAccount.address;
    previousAccountAddressRef.current = currentAccount.address;

    if (accountChanged) {
      previousRefreshSignalRef.current = notificationRefreshSignal;

      if (isAllFeed) {
        void refetchAll();
      } else {
        void refetchFiltered();
      }

      return;
    }

    if (previousRefreshSignalRef.current === notificationRefreshSignal) {
      return;
    }

    previousRefreshSignalRef.current = notificationRefreshSignal;

    if (isAllFeed) {
      void refreshNotificationsPreservingPagination(
        apolloClient,
        allNotificationsRequest
      );
      return;
    }

    if (filteredRequest) {
      void refreshNotificationsPreservingPagination(
        apolloClient,
        filteredRequest
      );
    }
  }, [
    apolloClient,
    currentAccount,
    filteredRequest,
    isAllFeed,
    notificationRefreshSignal,
    refetchAll,
    refetchFiltered,
    usesSharedInbox
  ]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [feedType, mainColumnScrollRef]);

  const notifications = useMemo(() => {
    if (usesSharedInbox && inbox) {
      return inbox.notifications;
    }

    const sourceItems = isAllFeed
      ? ((allData?.notifications?.items ?? []) as AnyNotificationFragment[])
      : ((filteredData?.notifications?.items ??
          []) as AnyNotificationFragment[]);

    return prepareNotificationListItems(
      sourceItems,
      currentAccount?.address,
      feedType
    );
  }, [
    allData?.notifications?.items,
    currentAccount?.address,
    feedType,
    filteredData?.notifications?.items,
    inbox,
    isAllFeed,
    usesSharedInbox
  ]);

  const sections = useMemo(
    () =>
      groupByTimeline(
        buildNotificationFeedRows(notifications),
        ({ notification }) => getNotificationTimestamp(notification),
        locale
      ),
    [locale, notifications]
  );

  const hasMore = usesSharedInbox
    ? Boolean(inbox?.hasMore)
    : isAllFeed
      ? Boolean(allData?.notifications?.pageInfo?.next)
      : Boolean(filteredData?.notifications?.pageInfo?.next);

  const loading = usesSharedInbox
    ? Boolean(inbox?.loading)
    : isAllFeed
      ? allLoading
      : filteredLoading;
  const error = usesSharedInbox
    ? undefined
    : isAllFeed
      ? allError
      : filteredError;

  useMainColumnScrollLock(true, loading, {
    hasContent: notifications.length > 0
  });

  const readNotificationPage = useCallback(
    (request: NotificationRequest) => {
      const cached = apolloClient.readQuery<NotificationsQuery>({
        query: NotificationsDocument,
        variables: { request }
      });

      return {
        items: cached?.notifications?.items ?? [],
        nextCursor: cached?.notifications?.pageInfo?.next
      };
    },
    [apolloClient]
  );

  useEffect(() => {
    if (usesSharedInbox || isAllFeed || !filteredRequest) {
      return;
    }

    if (!isSparseNotificationFeedType(feedType)) {
      return;
    }

    if (filteredLoading && !filteredData?.notifications?.items?.length) {
      return;
    }

    let cancelled = false;
    const backfillTimer = window.setTimeout(() => {
      if (cancelled) {
        return;
      }

      void ensureMinVisibleNotifications({
        feedType,
        fetchMore: fetchMoreFiltered,
        getPage: () => readNotificationPage(filteredRequest),
        request: filteredRequest,
        viewerAddress: currentAccount?.address
      }).catch(() => {
        if (cancelled) {
          return;
        }
      });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(backfillTimer);
    };
  }, [
    currentAccount?.address,
    feedType,
    fetchMoreFiltered,
    filteredData?.notifications?.items?.length,
    filteredLoading,
    filteredRequest,
    isAllFeed,
    readNotificationPage,
    usesSharedInbox
  ]);

  const handleEndReached = useCallback(async () => {
    if (usesSharedInbox && inbox) {
      await inbox.fetchMore();
      return;
    }

    if (isAllFeed) {
      await fetchMoreNotificationsWithFilterRetry({
        feedType: NotificationFeedType.All,
        fetchMore: fetchMoreAll,
        getPage: () => readNotificationPage(allNotificationsRequest),
        request: allNotificationsRequest,
        viewerAddress: currentAccount?.address
      });
      return;
    }

    if (!filteredRequest) {
      return;
    }

    await fetchMoreNotificationsWithFilterRetry({
      feedType,
      fetchMore: fetchMoreFiltered,
      getPage: () => readNotificationPage(filteredRequest),
      request: filteredRequest,
      viewerAddress: currentAccount?.address
    });
  }, [
    currentAccount?.address,
    feedType,
    fetchMoreAll,
    fetchMoreFiltered,
    filteredRequest,
    inbox,
    isAllFeed,
    readNotificationPage,
    usesSharedInbox
  ]);

  const getIsUnread = useCallback(
    (notification: AnyNotificationFragment) => {
      if (!currentAccount) {
        return false;
      }

      const lastSeenTimestamp = resolveLastSeenNotificationTimestamp(
        lastSeenNotificationTimestamps,
        currentAccount.address
      );
      const readNotificationIds =
        readNotificationIdsByAccount[currentAccount.address] ?? [];

      return isNotificationUnread({
        lastSeenTimestamp,
        notification,
        readNotificationIds
      });
    },
    [
      currentAccount,
      lastSeenNotificationTimestamps,
      readNotificationIdsByAccount
    ]
  );

  useEffect(() => {
    if (!onLoadedUnreadChange) {
      return;
    }

    const allLoadedNotificationIds = [
      ...new Set(
        notifications.flatMap((notification) => {
          const stableId = getNotificationStableId(notification);

          if (!stableId) {
            return [];
          }

          return [stableId];
        })
      )
    ];
    const unreadNotificationIds = [
      ...new Set(
        notifications.flatMap((notification) => {
          const stableId = getNotificationStableId(notification);

          if (!stableId || !getIsUnread(notification)) {
            return [];
          }

          return [stableId];
        })
      )
    ];

    onLoadedUnreadChange({
      allLoadedNotificationIds,
      hasUnread: unreadNotificationIds.length > 0,
      unreadNotificationIds
    });
  }, [getIsUnread, notifications, onLoadedUnreadChange]);

  if (loading) {
    return <NotificationShimmer />;
  }

  if (error) {
    return (
      <ErrorMessage
        error={error}
        onRetry={() => (isAllFeed ? refetchAll() : refetchFiltered())}
        title={t("notifications.failedToLoad")}
      />
    );
  }

  if (!notifications.length) {
    return (
      <EmptyState
        hideCard
        icon={<BellIcon />}
        message={
          <>
            <span className="block font-semibold text-text-primary">
              {t(getEmptyNotificationMessageKey(feedType))}
            </span>
            {isAllFeed ? (
              <>
                <span className="mt-1 block">
                  {t("notifications.emptyInboxHint")}
                </span>
                <Button className="mt-4" onClick={() => openComposeModal()}>
                  {t("navbar.createPost")}
                </Button>
              </>
            ) : null}
          </>
        }
      />
    );
  }

  return (
    <>
      <div className="pb-1">
        {sections.map(({ items, section }, index) => (
          <section
            aria-label={section?.label}
            key={section?.key ?? `undated-${index}`}
          >
            {section ? (
              <h2
                className={cn(
                  NOTIFICATION_HEADING_CLASS,
                  "font-bold text-base text-text-primary tracking-tight"
                )}
              >
                {section.label}
              </h2>
            ) : null}
            <ul className="m-0 list-none p-0">
              {items.map(({ id, notification }) => (
                <NotificationListRow
                  id={id}
                  isUnread={getIsUnread(notification)}
                  key={id}
                  notification={notification}
                  onOpen={handleOpen}
                  onPointerDown={handleNotificationRowPointerDown}
                  onPointerEnter={handleNotificationRowPointerEnter}
                  onPointerLeave={cancelHoverPrefetch}
                />
              ))}
            </ul>
          </section>
        ))}
        <ListLoadMoreFooter
          disabled={loading}
          hasMore={hasMore}
          onLoadMore={handleEndReached}
          scrollRootRef={mainColumnScrollRef ?? undefined}
        />
      </div>
      <NotificationFollowersModal
        accounts={followersModalAccounts ?? []}
        onClose={() => setFollowersModalAccounts(null)}
        show={followersModalAccounts !== null}
      />
    </>
  );
};

export default memo(List);
