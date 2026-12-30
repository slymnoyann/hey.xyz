import { NOTIFICATION_INDICATOR_SKIP_POLL_AFTER_REFRESH_MS } from "@/helpers/notifications/notificationIndicatorRequest";
import { createTrackedStore } from "@/store/createTrackedStore";

interface NotificationCoordinatorState {
  isNotificationsPageOpen: boolean;
  lastIndicatorRefreshedAt: number | null;
  markIndicatorRefreshed: () => void;
  setNotificationsPageOpen: (open: boolean) => void;
  shouldSkipIndicatorPoll: () => boolean;
}

const {
  store: notificationCoordinatorStore,
  useStore: useNotificationCoordinatorStore
} = createTrackedStore<NotificationCoordinatorState>((set, get) => ({
  isNotificationsPageOpen: false,
  lastIndicatorRefreshedAt: null,
  markIndicatorRefreshed: () => set({ lastIndicatorRefreshedAt: Date.now() }),
  setNotificationsPageOpen: (open) => set({ isNotificationsPageOpen: open }),
  shouldSkipIndicatorPoll: () => {
    const last = get().lastIndicatorRefreshedAt;

    if (!last) {
      return false;
    }

    return (
      Date.now() - last < NOTIFICATION_INDICATOR_SKIP_POLL_AFTER_REFRESH_MS
    );
  }
}));

const markNotificationIndicatorRefreshed = (): void => {
  notificationCoordinatorStore.getState().markIndicatorRefreshed();
};

const shouldSkipNotificationIndicatorPoll = (): boolean =>
  notificationCoordinatorStore.getState().shouldSkipIndicatorPoll();

export {
  markNotificationIndicatorRefreshed,
  notificationCoordinatorStore,
  shouldSkipNotificationIndicatorPoll,
  useNotificationCoordinatorStore
};
