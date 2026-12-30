import { Localstorage } from "@/data/storage";
import { broadcastCrossTabNotification } from "@/helpers/crossTabNotificationBus";
import { maxIsoTimestamp } from "@/helpers/notifications/maxIsoTimestamp";
import { resolveLastSeenNotificationTimestamp } from "@/helpers/notifications/resolveLastSeenNotificationTimestamp";
import { createPersistedTrackedStore } from "@/store/createTrackedStore";
import { markNotificationIndicatorRefreshed } from "@/store/non-persisted/notifications/useNotificationCoordinatorStore";

interface State {
  /**
   * The reader comes to the list anew: what they already looked at last time
   * is not new any more, opened or not.
   */
  beginNotificationVisit: (address: string) => void;
  getLastSeenNotificationTimestamp: (address: string) => string;
  getReadNotificationIds: (address: string) => string[];
  incrementNotificationRefreshSignal: () => void;
  lastSeenNotificationTimestamps: Record<string, string>;
  markAllNotificationsRead: (
    address: string,
    notificationIds?: string[],
    timestamp?: string
  ) => void;
  markNotificationRead: (address: string, notificationId: string) => void;
  notificationRefreshSignal: number;
  readNotificationIds: Record<string, string[]>;
  /**
   * Up to when the reader has looked at the list. Quiets the bell at once,
   * while the rows keep their mark until the next visit.
   */
  seenNotificationTimestamps: Record<string, string>;
  setNotificationsSeen: (address: string, timestamp: string) => void;
}

const resolveMarkAllLastSeenTimestamp = (
  lastSeenNotificationTimestamps: Record<string, string>,
  address: string,
  timestamp: string
): string => {
  const existingLastSeen = resolveLastSeenNotificationTimestamp(
    lastSeenNotificationTimestamps,
    address
  );
  const now = new Date().toISOString();

  return [timestamp, existingLastSeen, now].reduce(maxIsoTimestamp);
};

const { store: notificationStore, useStore: useNotificationStore } =
  createPersistedTrackedStore<State>(
    (set, get) => ({
      beginNotificationVisit: (address) =>
        set((state) => {
          const lastSeen = resolveLastSeenNotificationTimestamp(
            state.lastSeenNotificationTimestamps,
            address
          );
          const nextLastSeen = maxIsoTimestamp(
            lastSeen,
            state.seenNotificationTimestamps[address] ?? lastSeen
          );

          return nextLastSeen === lastSeen
            ? state
            : {
                lastSeenNotificationTimestamps: {
                  ...state.lastSeenNotificationTimestamps,
                  [address]: nextLastSeen
                }
              };
        }),
      getLastSeenNotificationTimestamp: (address) =>
        resolveLastSeenNotificationTimestamp(
          get().lastSeenNotificationTimestamps,
          address
        ),
      getReadNotificationIds: (address) =>
        get().readNotificationIds[address] ?? [],
      incrementNotificationRefreshSignal: () =>
        set((state) => ({
          notificationRefreshSignal: state.notificationRefreshSignal + 1
        })),
      lastSeenNotificationTimestamps: {},
      markAllNotificationsRead: (
        address,
        notificationIds = [],
        timestamp = new Date().toISOString()
      ) =>
        set((state) => {
          const nextLastSeen = resolveMarkAllLastSeenTimestamp(
            state.lastSeenNotificationTimestamps,
            address,
            timestamp
          );
          const existingIds = state.readNotificationIds[address] ?? [];
          const mergedIds =
            notificationIds.length > 0
              ? [...new Set([...existingIds, ...notificationIds])]
              : existingIds;

          return {
            lastSeenNotificationTimestamps: {
              ...state.lastSeenNotificationTimestamps,
              [address]: nextLastSeen
            },
            notificationRefreshSignal: state.notificationRefreshSignal + 1,
            readNotificationIds: {
              ...state.readNotificationIds,
              [address]: mergedIds
            }
          };
        }),
      markNotificationRead: (address, notificationId) =>
        set((state) => {
          const currentIds = state.readNotificationIds[address] ?? [];

          if (currentIds.includes(notificationId)) {
            return state;
          }

          return {
            readNotificationIds: {
              ...state.readNotificationIds,
              [address]: [...currentIds, notificationId]
            }
          };
        }),
      notificationRefreshSignal: 0,
      readNotificationIds: {},
      seenNotificationTimestamps: {},
      setNotificationsSeen: (address, timestamp) =>
        set((state) => {
          const current = state.seenNotificationTimestamps[address];
          const next = current
            ? maxIsoTimestamp(timestamp, current)
            : timestamp;

          return next === current
            ? state
            : {
                seenNotificationTimestamps: {
                  ...state.seenNotificationTimestamps,
                  [address]: next
                }
              };
        })
    }),
    { name: Localstorage.NotificationStore }
  );

const markNotificationReadRemote = (
  address: string,
  notificationId: string
): void => {
  notificationStore.getState().markNotificationRead(address, notificationId);
};

const markAllNotificationsReadWithBroadcast = (
  address: string,
  notificationIds: string[] = []
): void => {
  notificationStore
    .getState()
    .markAllNotificationsRead(address, notificationIds);

  const { lastSeenNotificationTimestamps } = notificationStore.getState();
  const timestamp = resolveLastSeenNotificationTimestamp(
    lastSeenNotificationTimestamps,
    address
  );

  markNotificationIndicatorRefreshed();
  broadcastCrossTabNotification({
    address,
    notificationIds,
    timestamp,
    type: "mark-all-read"
  });
};

const markNotificationReadWithBroadcast = (
  address: string,
  notificationId: string
): void => {
  notificationStore.getState().markNotificationRead(address, notificationId);
  broadcastCrossTabNotification({
    address,
    notificationId,
    type: "mark-read"
  });
};

/** Looked at in one tab, quiet in all of them. */
const markNotificationsSeenWithBroadcast = (
  address: string,
  timestamp: string
): void => {
  notificationStore.getState().setNotificationsSeen(address, timestamp);
  broadcastCrossTabNotification({ address, timestamp, type: "seen" });
};

const applyNotificationsSeenRemote = (
  address: string,
  timestamp: string
): void => {
  notificationStore.getState().setNotificationsSeen(address, timestamp);
};

const applyMarkAllNotificationsReadRemote = (
  address: string,
  timestamp: string,
  notificationIds: string[] = []
): void => {
  notificationStore
    .getState()
    .markAllNotificationsRead(address, notificationIds, timestamp);
};

export {
  applyMarkAllNotificationsReadRemote,
  applyNotificationsSeenRemote,
  markAllNotificationsReadWithBroadcast,
  markNotificationReadRemote,
  markNotificationReadWithBroadcast,
  markNotificationsSeenWithBroadcast,
  notificationStore,
  useNotificationStore
};
