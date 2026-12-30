import type {
  NotificationFilter,
  NotificationRequest
} from "@/indexer/generated";

/** Soft background indicator check while the app tab is visible. */
export const NOTIFICATION_INDICATOR_POLL_MS = 120_000;
/** Slower soft check while the notifications page itself is open. */
export const NOTIFICATION_INDICATOR_POLL_ON_PAGE_MS = 180_000;
export const NOTIFICATION_INDICATOR_SKIP_POLL_AFTER_REFRESH_MS = 30_000;
/** Sparse client-filtered tabs (Likes / Tips) backfill until this many visible rows. */
export const NOTIFICATION_SPARSE_TAB_MIN_VISIBLE_ITEMS = 12;
export const NOTIFICATION_SPARSE_TAB_MAX_PREFETCH_PAGES = 12;
export const NOTIFICATION_SPARSE_TAB_MAX_EMPTY_PAGES = 12;

export const notificationFilter: NotificationFilter = {
  includeLowScore: true,
  timeBasedAggregation: false
};

export const notificationIndicatorRequest: NotificationRequest = {
  filter: notificationFilter
};

export const allNotificationsRequest: NotificationRequest = {
  filter: notificationFilter
};
