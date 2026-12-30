import { useEffect } from "react";
import { getNotificationTimestamp } from "@/helpers/getNotificationTimestamp";
import {
  markNotificationsSeenWithBroadcast,
  notificationStore
} from "@/store/persisted/useNotificationStore";
import type { AnyNotificationFragment } from "@/types/notifications";

/** Long enough to have looked, not only passed through. */
const LOOK_MS = 1000;
/** Back from a post within this, it is still the same visit. */
const SAME_VISIT_MS = 5 * 60_000;

let lastLeft: { address: string; at: number } | null = null;

/**
 * One look at the list quiets the bell. The rows keep their mark for as long as
 * the visit lasts, a post opened and left again included, and lose it when the
 * reader comes the next time.
 */
export const useNotificationVisit = (
  address: string | undefined,
  notifications: readonly AnyNotificationFragment[],
  isVisible: boolean
): void => {
  useEffect(() => {
    if (!address) {
      return;
    }

    const isSameVisit =
      lastLeft?.address === address && Date.now() - lastLeft.at < SAME_VISIT_MS;

    if (!isSameVisit) {
      notificationStore.getState().beginNotificationVisit(address);
    }

    return () => {
      lastLeft = { address, at: Date.now() };
    };
  }, [address]);

  const [newest] = notifications;
  const newestAt = newest ? getNotificationTimestamp(newest) : null;

  useEffect(() => {
    if (!address || !newestAt || !isVisible) {
      return;
    }

    const timer = window.setTimeout(
      () => markNotificationsSeenWithBroadcast(address, newestAt),
      LOOK_MS
    );

    return () => window.clearTimeout(timer);
  }, [address, isVisible, newestAt]);
};
