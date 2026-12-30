import { XMarkIcon } from "@heroicons/react/24/outline";
import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router";
import LoginButton from "@/components/Shared/LoginButton";
import SignupButton from "@/components/Shared/Navbar/SignupButton";
import { Text } from "@/components/Shared/UI/Typography";
import {
  accountMatchesProfileRoute,
  parseProfileRouteParams
} from "@/helpers/accountMatchesProfileRoute";
import cn from "@/helpers/cn";
import getAccount from "@/helpers/getAccount";
import { MOBILE_BOTTOM_CHROME_CLASS } from "@/helpers/mobileBottomChrome";
import { isPostDetailOverlayPath } from "@/helpers/navigation/homeKeepAlivePaths";
import { readProfileBootstrap } from "@/helpers/readProfileBootstrap";
import { useLocale } from "@/hooks/useLocale";
import useToastBottomLift from "@/hooks/useToastBottomLift";
import { formatTranslation } from "@/i18n/formatTranslation";
import {
  usePageDocksBottomAction,
  usePageOwnsGuestInvite
} from "@/store/non-persisted/guest/usePageGuestInviteStore";
import { useAccountLinkStore } from "@/store/non-persisted/navigation/useAccountLinkStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { hydrateAuthTokens } from "@/store/persisted/useAuthStore";

/**
 * A dismissed bar stays dismissed for a week. Re-asking on every navigation is
 * what made the old bar read as nagging: the reader said no, so the answer has
 * to last longer than a page view.
 */
const GUEST_BAR_DISMISS_KEY = "hey:guest-bar-dismissed-at";
const GUEST_BAR_DISMISS_DAYS = 7;

const isRecentlyDismissed = (): boolean => {
  try {
    const raw = localStorage.getItem(GUEST_BAR_DISMISS_KEY);

    if (!raw) {
      return false;
    }

    const dismissedAt = Number(raw);

    if (!Number.isFinite(dismissedAt)) {
      return false;
    }

    return Date.now() - dismissedAt < GUEST_BAR_DISMISS_DAYS * 86_400_000;
  } catch {
    return false;
  }
};

const GuestAuthBottomBar = () => {
  const { t } = useLocale();
  const { pathname } = useLocation();
  const { currentAccount } = useAccountStore();
  const { accessToken } = hydrateAuthTokens();
  const { cachedAccount } = useAccountLinkStore();
  const pageOwnsInvite = usePageOwnsGuestInvite();
  const pageDocksBottomAction = usePageDocksBottomAction();
  const [isDismissed, setIsDismissed] = useState(isRecentlyDismissed);
  // Toasts sit above this bar instead of covering its sign-up buttons.
  const toastLiftRef = useToastBottomLift();
  const profileRoute = useMemo(
    () => parseProfileRouteParams(pathname),
    [pathname]
  );

  // The bar is a session-level nudge; resetting on a fresh visit keeps it from
  // following the same reader for a week after a page reload.
  useEffect(() => {
    setIsDismissed(isRecentlyDismissed());
  }, []);

  const profileName = useMemo(() => {
    if (!profileRoute) {
      return null;
    }

    if (
      cachedAccount &&
      accountMatchesProfileRoute(cachedAccount, profileRoute)
    ) {
      return getAccount(cachedAccount).name;
    }

    const bootstrap = readProfileBootstrap(profileRoute);

    if (bootstrap?.name?.trim()) {
      return bootstrap.name.trim();
    }

    if (profileRoute.username) {
      return profileRoute.username;
    }

    return null;
  }, [cachedAccount, profileRoute]);

  if (currentAccount || accessToken || isDismissed) {
    return null;
  }

  /*
    One primary invitation per screen. The bar yields to a page wall, to the
    home feed's own invite row and to the reply prompt on a post page, and it is only needed while the rail card is
    hidden (below the sidebar breakpoint) — on a wide screen the rail already
    carries the same two buttons.
  */
  if (
    pageOwnsInvite ||
    pageDocksBottomAction ||
    pathname === "/" ||
    isPostDetailOverlayPath(pathname)
  ) {
    return null;
  }

  // Using `guest.join.title`
  // avoids echoing "Hey'e katıl" directly beside the "Hey'e katıl" CTA button.
  const title = profileName
    ? formatTranslation(t("account.feed.guestFeed.followTitle"), {
        name: profileName
      })
    : t("guest.join.title");

  const handleDismiss = () => {
    try {
      localStorage.setItem(GUEST_BAR_DISMISS_KEY, String(Date.now()));
    } catch {
      //
    }

    setIsDismissed(true);
  };

  return (
    <div
      className={cn(
        "guest-bar-enter fixed inset-x-0 z-chrome border-t",
        // The nav's full height (see layoutShell): 2.75rem alone sat the bar
        // 9px down over the nav's top edge.
        "bottom-[calc(2.75rem+0.5625rem+env(safe-area-inset-bottom,0px))] md:bottom-0",
        // The rail card replaces this bar on wide screens (1108px is the
        // sidebar breakpoint), so the two never ask on one screen.
        "min-[1108px]:hidden",
        MOBILE_BOTTOM_CHROME_CLASS,
        // Desktop: own elevation. Mobile: flush on nav (nav keeps the shared shadow).
        "md:shadow-chrome-lift"
      )}
      ref={toastLiftRef}
    >
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-px bg-border-subtle"
      />
      {/*
        Constrained to the feed column so the bar never covers the rail's compose
        button or the last menu items, which are anchored bottom-left at the same
        height.
      */}
      <div className="mx-auto flex w-full max-w-3xl items-center gap-x-2 px-3 py-2 md:px-4">
        {/*
          The buttons never shrink, so in long languages (Tamil, Russian,
          German) the space left for the title can be a few pixels: a one-line
          truncate cut it to "H…". The title wraps to two lines when there is
          room and steps aside when there is not; the buttons already say what
          to do.
        */}
        <div className="@container min-w-0 flex-1">
          <Text className="@[5.5rem]:line-clamp-2 hidden hyphens-auto font-semibold leading-snug">
            {/* A phone has no room for a name beside two buttons. */}
            <span className="md:hidden">{t("guest.join.title")}</span>
            <span className="hidden md:inline">{title}</span>
          </Text>
          <Text className="mt-0.5 hidden truncate text-text-secondary md:block">
            {profileName
              ? t("account.feed.guestFeed.message")
              : t("home.guestFeed.message")}
          </Text>
        </div>
        <div className="flex shrink-0 items-center gap-x-2">
          <SignupButton className="min-w-0" surface="bottom_bar" />
          <LoginButton
            className="min-w-0"
            outline
            showIcon={false}
            surface="bottom_bar"
          />
        </div>
        <button
          aria-label={t("guest.bar.dismiss")}
          className="relative -mr-1.5 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-text-secondary outline-hidden transition-colors duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary focus-visible:bg-surface-hover"
          onClick={handleDismiss}
          type="button"
        >
          <XMarkIcon aria-hidden className="size-icon-lg" />
        </button>
      </div>
    </div>
  );
};

export default GuestAuthBottomBar;
