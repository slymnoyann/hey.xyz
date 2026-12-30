import { type RefetchQueriesInclude, useApolloClient } from "@apollo/client";
import {
  type MouseEvent,
  memo,
  type ReactNode,
  useEffect,
  useState
} from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useChatInboxStore } from "@/components/Messages/chatInboxState";
import NotificationIndicatorBadge from "@/components/Shared/UI/NotificationIndicatorBadge";
import Spinner from "@/components/Shared/UI/Spinner";
import Tooltip from "@/components/Shared/UI/Tooltip";
import { useMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { getActiveHomeFeedKey } from "@/helpers/navigation/activeHomeFeedKey";
import {
  navigateBackWithHistoryFallback,
  shouldHomeRestoreFeedFromDetailOverlay
} from "@/helpers/navigation/navigateBackFromPostDetailOverlay";
import { resetHomeFeedScrollToTop } from "@/helpers/resetHomeFeedScrollToTop";
import { runStickyTabReTap } from "@/helpers/runStickyTabReTap";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import useHasNewNotifications from "@/hooks/useHasNewNotifications";
import { useLocale } from "@/hooks/useLocale";
import useVisibleHomeFeedSoftRefresh from "@/hooks/useVisibleHomeFeedSoftRefresh";
import { formatTranslation } from "@/i18n/formatTranslation";
import { NotificationsDocument } from "@/indexer/generated";
import { HOME_FEED_SOFT_REFRESH_SPINNER_TIMEOUT_MS } from "@/store/non-persisted/home/useHomeFeedManualRefreshStore";
import { markNotificationIndicatorRefreshed } from "@/store/non-persisted/notifications/useNotificationCoordinatorStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { useNotificationStore } from "@/store/persisted/useNotificationStore";
import NavbarRailIcon from "./NavbarRailIcon";
import {
  NAV_ICON_BOX,
  NAV_ITEM_LABEL,
  NAV_ITEM_LINK,
  NAV_RAIL_SLOT
} from "./navIconStyles";
import type { NavRailLinkConfig } from "./navItems.config";

interface NavbarRailLinkProps {
  config: NavRailLinkConfig;
}

const NavbarRailLink = ({ config }: NavbarRailLinkProps) => {
  const { t } = useLocale();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const mainColumnScrollRef = useMainColumnScrollRef();
  const { currentAccount } = useAccountStore();
  // Only the Notifications link draws the badge; the other links skip the inbox.
  const { hasNewNotifications, newNotificationCount, showDotOnly } =
    useHasNewNotifications({ enabled: config.path === "/notifications" });
  const { incrementNotificationRefreshSignal } = useNotificationStore();
  const { unreadCount: chatUnreadCount } = useChatInboxStore();
  const { bumpVisible, clearVisibleRefreshing, feedType, isVisibleRefreshing } =
    useVisibleHomeFeedSoftRefresh();
  const client = useApolloClient();
  const [isRefreshingRoute, setIsRefreshingRoute] = useState(false);

  const { path, titleKey } = config;
  const isActive =
    path === "/"
      ? pathname === "/"
      : path === "/community"
        ? pathname === "/my-community" ||
          pathname.startsWith("/my-community/") ||
          pathname === "/community" ||
          pathname.startsWith("/community/") ||
          pathname.startsWith("/g/")
        : path === "/leaderboard"
          ? pathname === "/leaderboard" ||
            pathname.startsWith("/leaderboard/") ||
            pathname === "/user-rewards" ||
            pathname.startsWith("/user-rewards/") ||
            pathname.startsWith("/social-payment/leaderboard")
          : pathname === path || pathname.startsWith(`${path}/`);
  const isHomeFeedRefreshing =
    path === "/" && pathname === "/" && isVisibleRefreshing;
  const showNotificationBadge =
    Boolean(currentAccount) && path === "/notifications";
  const showMessagesBadge = Boolean(currentAccount) && path === "/messages";
  const title = t(titleKey);
  const notificationAriaLabel =
    showNotificationBadge && hasNewNotifications && newNotificationCount > 0
      ? `${title}, ${formatTranslation(
          t("common.accessibility.notificationsCount"),
          { count: newNotificationCount }
        )}`
      : showMessagesBadge && chatUnreadCount > 0
        ? `${title}, ${formatTranslation(t("messages.unreadCount"), {
            count: chatUnreadCount
          })}`
        : title;

  useEffect(() => {
    if (!isRefreshingRoute || path !== "/" || isVisibleRefreshing) {
      return;
    }

    setIsRefreshingRoute(false);
  }, [isRefreshingRoute, isVisibleRefreshing, path]);

  useEffect(() => {
    if (path !== "/" || !isHomeFeedRefreshing) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      clearVisibleRefreshing();
      setIsRefreshingRoute(false);
    }, HOME_FEED_SOFT_REFRESH_SPINNER_TIMEOUT_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [clearVisibleRefreshing, isHomeFeedRefreshing, path]);

  const notificationAccessory = showNotificationBadge ? (
    <NotificationIndicatorBadge
      count={hasNewNotifications ? newNotificationCount : 0}
      showDotOnly={showDotOnly}
    />
  ) : showMessagesBadge ? (
    <NotificationIndicatorBadge count={chatUnreadCount} />
  ) : null;

  let icon: ReactNode = (
    <NavbarRailIcon
      accessory={notificationAccessory}
      iconKey={config.iconKey}
      isActive={isActive}
      outline={config.outline}
      solid={config.solid}
    />
  );

  if (isRefreshingRoute || isHomeFeedRefreshing) {
    icon = (
      <span className={NAV_ICON_BOX}>
        <Spinner size="sm" />
      </span>
    );
  }

  const handleClick = async (e: MouseEvent<HTMLAnchorElement>) => {
    // A modifier click means "open this in a new tab/window": let the browser
    // follow the real href instead of trading the navigation for a dialog.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }

    /*
      Every rail row is a real destination, including the ones that need an
      account. Opening a login dialog on top of a navigation the reader asked
      for hid the page they wanted to see — the page itself already answers a
      guest with its own wall, and that wall explains more than a dialog can.
    */
    if (shouldHomeRestoreFeedFromDetailOverlay(pathname, path)) {
      e.preventDefault();
      navigateBackWithHistoryFallback(navigate, "/", pathname);
      return;
    }

    // From one stock's page the list is somewhere to go, not to scroll up to.
    const isSameRoute =
      path === "/" || path === "/stock"
        ? pathname === path
        : pathname === path || pathname.startsWith(`${path}/`);
    if (!isSameRoute) {
      hapticSelection();
      return;
    }
    e.preventDefault();

    const scrollElement = mainColumnScrollRef.current;

    if (path === "/") {
      runStickyTabReTap({
        onScrollToTop: () => {
          resetHomeFeedScrollToTop(
            feedType,
            scrollElement,
            getActiveHomeFeedKey()
          );
        },
        onSoftRefresh: () => {
          setIsRefreshingRoute(true);
          bumpVisible({ showTabSpinner: false });
        },
        scrollElement
      });
      return;
    }

    if (path === "/notifications") {
      runStickyTabReTap({
        onScrollToTop: () => {
          scrollMainColumnToTop(scrollElement);
        },
        onSoftRefresh: () => {
          incrementNotificationRefreshSignal();
          setIsRefreshingRoute(true);
          void client
            .refetchQueries({
              include: [NotificationsDocument] as RefetchQueriesInclude
            })
            .then(() => {
              markNotificationIndicatorRefreshed();
            })
            .finally(() => {
              setIsRefreshingRoute(false);
            });
        },
        scrollElement
      });
      return;
    }

    scrollMainColumnToTop(scrollElement);
  };

  return (
    <Tooltip
      className={cn(NAV_RAIL_SLOT, showNotificationBadge && "overflow-visible")}
      collapsedOnly
      content={title}
    >
      <Link
        aria-current={isActive ? "page" : undefined}
        aria-label={notificationAriaLabel}
        className={cn(
          NAV_ITEM_LINK,
          showNotificationBadge && "overflow-visible"
        )}
        onClick={handleClick}
        to={path}
      >
        {icon}
        <span className={NAV_ITEM_LABEL}>{title}</span>
      </Link>
    </Tooltip>
  );
};

export default memo(NavbarRailLink);
