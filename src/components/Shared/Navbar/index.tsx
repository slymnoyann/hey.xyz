import { UserCircleIcon } from "@heroicons/react/24/outline";
import { lazy, type MouseEvent, memo, Suspense, useCallback } from "react";
import { Link, useLocation } from "react-router";
import Image from "@/components/Shared/UI/Image";
import StaticTooltip from "@/components/Shared/UI/StaticTooltip";
import { useMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { TABLET_MIN_WIDTH_QUERY } from "@/helpers/mobileFeedPerformance";
import { useMediaQuery } from "@/hooks/browserHooks";
import { useLocale } from "@/hooks/useLocale";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import NavbarRailNav from "./NavbarRailNav";
import {
  NAV_ASIDE,
  NAV_COLLAPSED_ONLY,
  NAV_EXPANDED_ONLY,
  NAV_ICON_BOX,
  NAV_ITEM_LABEL,
  NAV_ITEM_LINK,
  NAV_LOGO_LINK,
  NAV_RAIL_SLOT,
  NAV_STACK,
  navIconClassName
} from "./navIconStyles";

const AccountMenu = lazy(() => import("./AccountMenu"));
const NavbarSettingsLink = lazy(() =>
  import("./AccountMenu").then((module) => ({
    default: module.NavbarSettingsLink
  }))
);
const SignedAccount = lazy(() => import("./SignedAccount"));
const NavbarNewPostComposeButton = lazy(() =>
  import("@/components/Composer/NewPostFloatingAction").then((module) => ({
    default: module.NavbarNewPostComposeButton
  }))
);

const Navbar = () => {
  const { t } = useLocale();
  const { pathname } = useLocation();
  const mainColumnScrollRef = useMainColumnScrollRef();
  const { currentAccount } = useAccountStore();
  const { setShowAuthModal } = useAuthModalStore();
  // The rail lives in a `hidden md:block` shell. Below md it is never seen,
  // yet its lazy parts (account menu, compose button, signed account) were
  // fetched on every mobile load, ahead of the page's own content. They load
  // when the rail can actually show; the placeholders keep the same size.
  const isRailVisible = useMediaQuery(TABLET_MIN_WIDTH_QUERY);

  const handleLogoClick = useCallback(
    (e: MouseEvent<HTMLAnchorElement>) => {
      if (pathname === "/") {
        e.preventDefault();
        mainColumnScrollRef.current
          ? (mainColumnScrollRef.current.scrollTop = 0)
          : window.scrollTo(0, 0);
      }
    },
    [pathname, mainColumnScrollRef]
  );

  const handleAuthClick = useCallback(() => {
    hapticSelection();
    setShowAuthModal(true, "login");
  }, [setShowAuthModal]);

  const loginButton = (
    <>
      <button
        className={cn(NAV_ITEM_LINK, NAV_EXPANDED_ONLY)}
        onClick={handleAuthClick}
        type="button"
      >
        <span className={NAV_ICON_BOX}>
          <UserCircleIcon
            aria-hidden
            className={navIconClassName(false, "login")}
          />
        </span>
        <span className={NAV_ITEM_LABEL}>{t("navbar.login")}</span>
      </button>
      <div className={NAV_COLLAPSED_ONLY}>
        <StaticTooltip
          className={NAV_RAIL_SLOT}
          collapsedOnly
          content={t("navbar.login")}
        >
          <button
            aria-label={t("navbar.login")}
            className={NAV_ITEM_LINK}
            onClick={handleAuthClick}
            type="button"
          >
            <span className={NAV_ICON_BOX}>
              <UserCircleIcon
                aria-hidden
                className={navIconClassName(false, "login")}
              />
            </span>
          </button>
        </StaticTooltip>
      </div>
    </>
  );

  return (
    <aside className={NAV_ASIDE}>
      <div className="relative flex min-h-0 w-full flex-1 flex-col">
        <div className={NAV_STACK}>
          <Link className={NAV_LOGO_LINK} onClick={handleLogoClick} to="/">
            <span className={NAV_ICON_BOX}>
              <Image
                alt={t("common.brandLogoAlt")}
                className="size-6"
                height={32}
                priority
                src="/logo-nav.png"
                width={32}
              />
            </span>
          </Link>
          {/* Fifteen animated links nobody sees below md: each phone render
              paid for them on every route change. */}
          {isRailVisible ? <NavbarRailNav /> : null}
          {currentAccount ? (
            isRailVisible ? (
              <>
                <Suspense fallback={null}>
                  <SignedAccount />
                </Suspense>
                <Suspense fallback={null}>
                  <NavbarSettingsLink />
                </Suspense>
              </>
            ) : null
          ) : (
            loginButton
          )}
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-surface-canvas to-transparent"
        />
      </div>
      <div className="w-full shrink-0 space-y-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))]">
        {isRailVisible ? (
          <Suspense fallback={<div aria-hidden className="h-11 w-full" />}>
            <NavbarNewPostComposeButton />
          </Suspense>
        ) : (
          <div aria-hidden className="h-11 w-full" />
        )}
        {isRailVisible ? (
          <Suspense fallback={<div aria-hidden className="h-11 w-full" />}>
            <AccountMenu />
          </Suspense>
        ) : (
          <div aria-hidden className="h-11 w-full" />
        )}
      </div>
    </aside>
  );
};

export default memo(Navbar);
