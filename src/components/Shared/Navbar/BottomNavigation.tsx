import { useApolloClient } from "@apollo/client";
import {
  BellIcon as BellIconSolid,
  HomeIcon as HomeIconSolid,
  MagnifyingGlassIcon as MagnifyingGlassIconSolid,
  TrophyIcon as TrophyIconSolid,
  UserIcon as UserIconSolid
} from "@heroicons/react/24/solid";
import { type MouseEvent, memo, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useChatInboxStore } from "@/components/Messages/chatInboxState";
import IconSwap from "@/components/Shared/Transitions/IconSwap";
import { AvatarImage } from "@/components/Shared/UI/Image";
import NotificationIndicatorBadge from "@/components/Shared/UI/NotificationIndicatorBadge";
import Spinner from "@/components/Shared/UI/Spinner";
import { useMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { MESSAGES_ENABLED } from "@/data/features";
import cn from "@/helpers/cn";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import { hapticSelection } from "@/helpers/haptics";
import { MOBILE_BOTTOM_CHROME_CLASS } from "@/helpers/mobileBottomChrome";
import { MOBILE_MAX_WIDTH_QUERY } from "@/helpers/mobileFeedPerformance";
import { getActiveHomeFeedKey } from "@/helpers/navigation/activeHomeFeedKey";
import {
  navigateBackWithHistoryFallback,
  shouldHomeRestoreFeedFromDetailOverlay
} from "@/helpers/navigation/navigateBackFromPostDetailOverlay";
import { warmPhoneTabRoutes } from "@/helpers/preloadRouteChunkForPath";
import { resetHomeFeedScrollToTop } from "@/helpers/resetHomeFeedScrollToTop";
import { runStickyTabReTap } from "@/helpers/runStickyTabReTap";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { focusSearchField } from "@/helpers/search/searchField";
import useHasNewNotifications from "@/hooks/useHasNewNotifications";
import { useLocale } from "@/hooks/useLocale";
import useVisibleHomeFeedSoftRefresh from "@/hooks/useVisibleHomeFeedSoftRefresh";
import type { TranslationKey } from "@/i18n/createTranslator";
import { formatTranslation } from "@/i18n/formatTranslation";
import { NotificationsDocument } from "@/indexer/generated";
import { HOME_FEED_SOFT_REFRESH_SPINNER_TIMEOUT_MS } from "@/store/non-persisted/home/useHomeFeedManualRefreshStore";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { markNotificationIndicatorRefreshed } from "@/store/non-persisted/notifications/useNotificationCoordinatorStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { useNotificationStore } from "@/store/persisted/useNotificationStore";
import AnimatedIcon, { useNavIconPlayback } from "./AnimatedIcon";
import NavMotionGlyph from "./NavMotionGlyph";
import { NAV_ICON_ACTIVE_PART } from "./navIconMotions";
import type { NavIcon } from "./navItems.config";
import { getNavRailLinkByPath } from "./navItems.config";
import type { NavRailIconKey } from "./navRailIconOptics";

interface NavigationItemProps {
  path: string;
  label: string;
  iconKey: NavRailIconKey;
  solid: NavIcon;
  isActive: boolean;
  isRefreshing?: boolean;
  /** Signed-in account avatar: the Profile tab shows the face, not a glyph. */
  avatarSrc?: string;
  avatarName?: string;
  onClick?: (e: MouseEvent) => void;
  notificationBadgeCount?: number;
  showNotificationDotOnly?: boolean;
  ariaLabel?: string;
  /** Opens a dialog instead of navigating, so it is a button, not a link. */
  isAction?: boolean;
}

const NavigationItem = ({
  path,
  label,
  iconKey,
  avatarName,
  avatarSrc,
  solid: SolidIcon,
  isActive,
  isRefreshing = false,
  onClick,
  notificationBadgeCount,
  showNotificationDotOnly = false,
  ariaLabel,
  isAction = false
}: NavigationItemProps) => {
  const { iconRef, playFromFocus, playFromPointer } =
    useNavIconPlayback(isActive);
  const activePart =
    NAV_ICON_ACTIVE_PART[iconKey as keyof typeof NAV_ICON_ACTIVE_PART];
  const itemClassName =
    "group flex min-w-0 flex-1 touch-manipulation items-stretch outline-none focus-visible:bg-surface-hover";

  const content = (
    <span className="flex min-h-11 w-full min-w-0 items-center justify-center overflow-visible px-0.5">
      <span
        className={cn(
          "relative flex items-center justify-center overflow-visible rounded-full px-4 py-1.5 transition-[background-color,color,transform] duration-150 ease-standard group-active:scale-[0.94] motion-reduce:group-active:scale-100",
          isActive
            ? "bg-surface-selected text-brand-text"
            : "text-text-secondary group-hover:text-text-primary"
        )}
      >
        <span className="relative flex size-6 shrink-0 items-center justify-center overflow-visible">
          {isRefreshing ? (
            <Spinner size="xs" />
          ) : avatarSrc ? (
            <AvatarImage
              alt={avatarName ?? ""}
              className={cn(
                "size-6 rounded-avatar bg-surface-inset object-cover",
                isActive && "ring-[1.5px] ring-brand-500"
              )}
              height={24}
              src={avatarSrc}
              width={24}
            />
          ) : (
            <AnimatedIcon name={iconKey} ref={iconRef}>
              <IconSwap
                a={<NavMotionGlyph className="size-6" iconKey={iconKey} />}
                b={
                  <span
                    className="flex items-center justify-center leading-none"
                    data-part={activePart?.part}
                    style={
                      activePart
                        ? {
                            transformBox: "view-box",
                            transformOrigin: activePart.origin
                          }
                        : undefined
                    }
                  >
                    <SolidIcon aria-hidden className="size-icon-xl" />
                  </span>
                }
                isB={isActive}
                withPop={false}
              />
            </AnimatedIcon>
          )}
          {notificationBadgeCount && notificationBadgeCount > 0 ? (
            <NotificationIndicatorBadge
              count={notificationBadgeCount}
              showDotOnly={showNotificationDotOnly}
            />
          ) : null}
        </span>
      </span>
    </span>
  );

  /*
    The guest "Log in" tab is the one slot that opens a dialog rather than a
    page, so it is a button: as a link it would carry the current URL as its
    href and offer "open in new tab" for a page that does not exist.
  */
  if (isAction) {
    return (
      <button
        aria-label={ariaLabel ?? label}
        className={itemClassName}
        onClick={onClick}
        onFocus={playFromFocus}
        onPointerEnter={playFromPointer}
        type="button"
      >
        {content}
      </button>
    );
  }

  return (
    <Link
      aria-current={isActive ? "page" : undefined}
      aria-label={ariaLabel ?? label}
      className={itemClassName}
      onClick={onClick}
      onFocus={playFromFocus}
      onPointerEnter={playFromPointer}
      to={path}
    >
      {content}
    </Link>
  );
};

const walletNavConfig = getNavRailLinkByPath("/wallet");
const messagesNavConfig = getNavRailLinkByPath("/messages");

const BottomNavigation = () => {
  const { t } = useLocale();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { currentAccount } = useAccountStore();
  const { setShowAuthModal } = useAuthModalStore();
  const mainColumnScrollRef = useMainColumnScrollRef();
  const client = useApolloClient();
  const { hasNewNotifications, newNotificationCount, showDotOnly } =
    useHasNewNotifications();
  const { incrementNotificationRefreshSignal } = useNotificationStore();
  const { unreadCount: chatUnreadCount } = useChatInboxStore();
  const { bumpVisible, clearVisibleRefreshing, feedType, isVisibleRefreshing } =
    useVisibleHomeFeedSoftRefresh();
  const [refreshingPath, setRefreshingPath] = useState<string | null>(null);
  const isSignedIn = Boolean(currentAccount);

  useEffect(() => {
    if (!window.matchMedia(MOBILE_MAX_WIDTH_QUERY).matches) {
      return;
    }

    // Well after the feed has painted and settled; see warmPhoneTabRoutes.
    return scheduleIdle(
      () =>
        warmPhoneTabRoutes(
          isSignedIn
            ? [
                "/search",
                "/wallet",
                "/notifications",
                ...(MESSAGES_ENABLED ? ["/messages"] : [])
              ]
            : ["/search"]
        ),
      { delayMs: 6000, timeoutMs: 4000 }
    );
  }, [isSignedIn]);

  useEffect(() => {
    if (refreshingPath !== "/" || isVisibleRefreshing) {
      return;
    }

    setRefreshingPath(null);
  }, [isVisibleRefreshing, refreshingPath]);

  useEffect(() => {
    if (refreshingPath !== "/" || !isVisibleRefreshing) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      clearVisibleRefreshing();
      setRefreshingPath(null);
    }, HOME_FEED_SOFT_REFRESH_SPINNER_TIMEOUT_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [clearVisibleRefreshing, isVisibleRefreshing, refreshingPath]);

  const handleScrollReTap = (_path: string, e: MouseEvent) => {
    const scrollElement = mainColumnScrollRef.current;
    e.preventDefault();
    runStickyTabReTap({
      onScrollToTop: () => {
        scrollMainColumnToTop(scrollElement);
      },
      onSoftRefresh: () => {
        scrollMainColumnToTop(scrollElement);
      },
      scrollElement
    });
  };

  const handleNavigationClick = async (
    path: string,
    e: MouseEvent,
    authAction = false
  ) => {
    // The one tab that is an action, not a destination: it opens the login
    // dialog in place. Every other tab is a page, so a guest lands on it.
    if (authAction) {
      e.preventDefault();
      setShowAuthModal(true, "login");
      return;
    }

    const scrollElement = mainColumnScrollRef.current;
    const isSameTab =
      path === "/settings"
        ? pathname.startsWith("/settings")
        : pathname === path;

    if (!isSameTab) {
      hapticSelection();
    }

    if (shouldHomeRestoreFeedFromDetailOverlay(pathname, path)) {
      e.preventDefault();
      navigateBackWithHistoryFallback(navigate, "/", pathname);
      return;
    }

    if (path === "/" && pathname === "/") {
      e.preventDefault();
      runStickyTabReTap({
        onScrollToTop: () => {
          resetHomeFeedScrollToTop(
            feedType,
            scrollElement,
            getActiveHomeFeedKey()
          );
        },
        onSoftRefresh: () => {
          setRefreshingPath("/");
          bumpVisible({ showTabSpinner: false });
        },
        scrollElement
      });
      return;
    }

    if (path === "/notifications" && pathname === "/notifications") {
      e.preventDefault();
      runStickyTabReTap({
        onScrollToTop: () => {
          scrollMainColumnToTop(scrollElement);
        },
        onSoftRefresh: () => {
          setRefreshingPath("/notifications");
          incrementNotificationRefreshSignal();
          void client
            .refetchQueries({
              include: [NotificationsDocument]
            })
            .then(() => {
              markNotificationIndicatorRefreshed();
            })
            .finally(() => {
              setRefreshingPath(null);
            });
        },
        scrollElement
      });
      return;
    }

    if (path === "/search" && pathname === "/search") {
      e.preventDefault();
      runStickyTabReTap({
        onScrollToTop: () => {
          scrollMainColumnToTop(scrollElement);
        },
        // At the top already: the reader wants to type.
        onSoftRefresh: focusSearchField,
        scrollElement
      });
      return;
    }

    if (
      (path === "/wallet" && pathname.startsWith("/wallet")) ||
      (path === "/settings" && pathname.startsWith("/settings"))
    ) {
      handleScrollReTap(path, e);
    }
  };

  const navigationItems: {
    iconKey: NavRailIconKey;
    labelKey: TranslationKey;
    solid: NavIcon;
    path: string;
    authAction?: boolean;
  }[] = [
    {
      iconKey: "home",
      labelKey: "navbar.home",
      path: "/",
      solid: HomeIconSolid
    },
    {
      iconKey: "search",
      labelKey: "navbar.search",
      path: "/search",
      solid: MagnifyingGlassIconSolid
    },
    /*
      Five phone slots for a guest, six signed in. A guest gets the two public feeds plus the leaderboard,
      and the last tab is the way into an account: wallet and notifications are
      account-shaped pages, so they only earn a tab once there is an account.
    */
    ...(currentAccount
      ? [
          ...(walletNavConfig
            ? [
                {
                  iconKey: walletNavConfig.iconKey,
                  labelKey: walletNavConfig.titleKey,
                  path: walletNavConfig.path,
                  solid: walletNavConfig.solid
                }
              ]
            : []),
          {
            iconKey: "notifications" as const,
            labelKey: "navbar.notifications" as const,
            path: "/notifications",
            solid: BellIconSolid
          }
        ]
      : [
          {
            iconKey: "leaderboard" as const,
            labelKey: "navbar.leaderboard" as const,
            path: "/leaderboard",
            solid: TrophyIconSolid
          }
        ]),
    // Messages sits next to the profile: both are the viewer's own spaces.
    ...(currentAccount && messagesNavConfig
      ? [
          {
            iconKey: messagesNavConfig.iconKey,
            labelKey: messagesNavConfig.titleKey,
            path: messagesNavConfig.path,
            solid: messagesNavConfig.solid
          }
        ]
      : []),
    // Signed in, the last tab is the viewer's own profile, with their avatar as
    // the glyph: the phone bar is a destination switcher, and a profile used to
    // leave every tab inactive.
    ...(currentAccount
      ? [
          {
            iconKey: "profile" as const,
            labelKey: "navbar.yourProfile" as const,
            path: getAccount(currentAccount).link,
            solid: UserIconSolid
          }
        ]
      : [
          {
            authAction: true,
            iconKey: "login" as const,
            labelKey: "navbar.login" as const,
            path: "#",
            solid: UserIconSolid
          }
        ])
  ];

  return (
    <nav
      className={cn(
        "fixed inset-x-0 bottom-0 z-chrome border-t pb-safe md:hidden",
        "shadow-chrome-lift",
        MOBILE_BOTTOM_CHROME_CLASS
      )}
    >
      <div className="flex items-stretch gap-0.5 px-1.5 py-1">
        {navigationItems.map(
          ({ path, labelKey, iconKey, solid, authAction }) => {
            const isProfileTab = iconKey === "profile";
            const isActive = isProfileTab
              ? pathname === path
              : path === "/settings"
                ? pathname.startsWith("/settings")
                : path === "/wallet" || path === "/messages"
                  ? pathname.startsWith(path)
                  : path === "/stock"
                    ? pathname.startsWith("/stock")
                    : path === "/leaderboard"
                      ? pathname === "/leaderboard" ||
                        pathname.startsWith("/leaderboard/") ||
                        pathname === "/user-rewards" ||
                        pathname.startsWith("/user-rewards/") ||
                        pathname.startsWith("/social-payment/leaderboard")
                      : pathname === path;
            const isHomeFeedRefreshing =
              path === "/" && pathname === "/" && isVisibleRefreshing;
            const isRefreshingItem =
              refreshingPath === path || isHomeFeedRefreshing;
            const isMessagesTab =
              Boolean(currentAccount) && path === "/messages";
            const notificationCount =
              currentAccount && hasNewNotifications && path === "/notifications"
                ? newNotificationCount
                : isMessagesTab
                  ? chatUnreadCount
                  : undefined;
            const label = t(labelKey);
            const ariaLabel =
              notificationCount && notificationCount > 0
                ? `${label}, ${formatTranslation(
                    t(
                      isMessagesTab
                        ? "messages.unreadCount"
                        : "common.accessibility.notificationsCount"
                    ),
                    { count: notificationCount }
                  )}`
                : label;

            return (
              <NavigationItem
                ariaLabel={ariaLabel}
                avatarName={
                  isProfileTab && currentAccount
                    ? getAccount(currentAccount).name
                    : undefined
                }
                avatarSrc={
                  isProfileTab && currentAccount
                    ? getAvatar(currentAccount)
                    : undefined
                }
                iconKey={iconKey}
                isAction={authAction}
                isActive={isActive}
                isRefreshing={isRefreshingItem}
                key={path}
                label={label}
                notificationBadgeCount={notificationCount}
                onClick={(e) => {
                  void handleNavigationClick(path, e, authAction);
                }}
                path={path}
                showNotificationDotOnly={
                  Boolean(currentAccount) &&
                  hasNewNotifications &&
                  path === "/notifications" &&
                  showDotOnly
                }
                solid={solid}
              />
            );
          }
        )}
      </div>
    </nav>
  );
};

export default memo(BottomNavigation);
