import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import type { NotificationFeedType } from "@/data/enums";
import {
  NOTIFICATION_FEED_TAB_QUERY_KEY,
  parseNotificationFeedTabFromQuery
} from "@/helpers/notificationFeedTabQuery";

interface UseNotificationFeedTabFromUrlOptions {
  feedType: NotificationFeedType;
  setFeedType: (nextType: NotificationFeedType) => void;
}

export const useNotificationFeedTabFromUrl = ({
  feedType,
  setFeedType
}: UseNotificationFeedTabFromUrlOptions): void => {
  const [searchParams] = useSearchParams();
  const hasAppliedUrlTabRef = useRef(false);

  useEffect(() => {
    if (hasAppliedUrlTabRef.current) {
      return;
    }

    const tabFromUrl = parseNotificationFeedTabFromQuery(
      searchParams.get(NOTIFICATION_FEED_TAB_QUERY_KEY)
    );

    if (!tabFromUrl || tabFromUrl === feedType) {
      hasAppliedUrlTabRef.current = true;
      return;
    }

    setFeedType(tabFromUrl);
    hasAppliedUrlTabRef.current = true;
  }, [feedType, searchParams, setFeedType]);
};
