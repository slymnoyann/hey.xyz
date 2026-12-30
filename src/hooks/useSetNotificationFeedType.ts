import {
  type Dispatch,
  type SetStateAction,
  startTransition,
  useCallback
} from "react";
import { useSearchParams } from "react-router";
import type { NotificationFeedType } from "@/data/enums";
import {
  NOTIFICATION_FEED_TAB_QUERY_KEY,
  notificationFeedTabToQuery
} from "@/helpers/notificationFeedTabQuery";

export const useSetNotificationFeedType = (
  feedType: NotificationFeedType,
  setFeedType: Dispatch<SetStateAction<NotificationFeedType>>
) => {
  const [searchParams, setSearchParams] = useSearchParams();

  return useCallback(
    (nextType: SetStateAction<NotificationFeedType>) => {
      const resolvedType =
        typeof nextType === "function" ? nextType(feedType) : nextType;

      if (resolvedType === feedType) {
        return;
      }

      startTransition(() => {
        setFeedType(resolvedType);
      });

      // Keep URL sync off the click critical path / router render storm.
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set(
        NOTIFICATION_FEED_TAB_QUERY_KEY,
        notificationFeedTabToQuery(resolvedType)
      );
      queueMicrotask(() => {
        setSearchParams(nextParams, { replace: true });
      });
    },
    [feedType, searchParams, setFeedType, setSearchParams]
  );
};
