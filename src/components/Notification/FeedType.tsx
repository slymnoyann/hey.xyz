import { type Dispatch, type SetStateAction, startTransition } from "react";
import { PAGE_TABS_CLASS } from "@/components/Shared/layoutShell";
import TabsFeedHeader from "@/components/Shared/UI/TabsFeedHeader";
import TabUnreadCountBadge from "@/components/Shared/UI/TabUnreadCountBadge";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { NotificationFeedType } from "@/data/enums";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import type { NotificationTabUnreadCounts } from "@/helpers/notifications/countNotificationTabUnreadCounts";
import { runStickyTabReTap } from "@/helpers/runStickyTabReTap";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import useIsMobileViewport from "@/hooks/useIsMobileViewport";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";
import { useNotificationStore } from "@/store/persisted/useNotificationStore";

interface FeedTypeProps {
  className?: string;
  feedType: NotificationFeedType;
  setFeedType: Dispatch<SetStateAction<NotificationFeedType>>;
  unreadCounts: NotificationTabUnreadCounts;
}

/** As they stand in the bar, for the swipe from one to the next. */
export const NOTIFICATION_TABS: readonly NotificationFeedType[] = [
  NotificationFeedType.All,
  NotificationFeedType.Mentions,
  NotificationFeedType.Comments,
  NotificationFeedType.Tips
];

const TAB_DEFINITIONS: {
  nameKey: TranslationKey;
  type: NotificationFeedType;
}[] = [
  {
    nameKey: "notifications.feed.all",
    type: NotificationFeedType.All
  },
  {
    nameKey: "notifications.feed.mentions",
    type: NotificationFeedType.Mentions
  },
  {
    nameKey: "notifications.feed.comments",
    type: NotificationFeedType.Comments
  },
  {
    nameKey: "notifications.feed.tips",
    type: NotificationFeedType.Tips
  }
];

const FeedType = ({
  className,
  feedType,
  setFeedType,
  unreadCounts
}: FeedTypeProps) => {
  const { t } = useLocale();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();
  const { incrementNotificationRefreshSignal } = useNotificationStore();
  const isMobileViewport = useIsMobileViewport();

  return (
    <TabsFeedHeader
      active={feedType}
      ariaLabel={t("navbar.notifications")}
      className={cn(PAGE_TABS_CLASS, className)}
      disableUnderlineLayoutAnimation={isMobileViewport}
      flexFillTabs
      layout="scroll"
      layoutId="notification_tab"
      setActive={(type) => {
        const nextType = type as NotificationFeedType;
        hapticSelection();

        if (nextType === feedType) {
          runStickyTabReTap({
            onScrollToTop: () => {
              scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
            },
            onSoftRefresh: () => {
              incrementNotificationRefreshSignal();
            },
            scrollElement: mainColumnScrollRef?.current ?? null
          });
          return;
        }

        startTransition(() => {
          setFeedType(nextType);
        });
      }}
      showScrollFade
      size="sm"
      stableTabMetrics
      tabs={TAB_DEFINITIONS.map((tab) => {
        const unreadCount = unreadCounts[tab.type];

        return {
          name: t(tab.nameKey),
          suffix: <TabUnreadCountBadge count={unreadCount} size="sm" />,
          type: tab.type
        };
      })}
    />
  );
};

export default FeedType;
