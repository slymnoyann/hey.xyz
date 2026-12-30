import type { FC, MouseEvent } from "react";
import { memo, useEffect, useId, useState } from "react";
import { useLocation } from "react-router";
import { useSignupStore } from "@/components/Shared/Auth/Signup/signupStore";
import {
  MOBILE_FAB_ABOVE_GUEST_BAR_CLASS,
  MOBILE_FAB_BOTTOM_CLASS
} from "@/components/Shared/layoutShell";
import AnimatedIcon, {
  useNavIconPlayback
} from "@/components/Shared/Navbar/AnimatedIcon";
import NavMotionGlyph from "@/components/Shared/Navbar/NavMotionGlyph";
import {
  NAV_COLLAPSED_ONLY,
  NAV_RAIL_SLOT
} from "@/components/Shared/Navbar/navIconStyles";
import StaticTooltip from "@/components/Shared/UI/StaticTooltip";
import {
  accountMatchesProfileRoute,
  parseProfileRouteParams
} from "@/helpers/accountMatchesProfileRoute";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { isGroupPagePath } from "@/helpers/isGroupPagePath";
import { useLocale } from "@/hooks/useLocale";
import { useComposerRouteFeedStore } from "@/store/non-persisted/composer/useComposerRouteFeedStore";
import { useHomeComposePromptVisibilityStore } from "@/store/non-persisted/home/useHomeComposePromptVisibilityStore";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface NewPostFloatingActionProps {
  feed?: string;
}

const FAB_MOBILE_BASE_CLASSES =
  "fixed right-5 z-chrome flex md:hidden size-12 cursor-pointer items-center justify-center rounded-full bg-brand-600 text-white shadow-card transition-[opacity,transform,background-color,box-shadow] duration-200 hover:bg-brand-700 hover:shadow-card-hover active:scale-[0.94] dark:hover:bg-brand-700";

const NAVBAR_BTN_CLASSES =
  "mx-auto flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-brand-600 text-white shadow-none transition-[transform,background-color] duration-200 hover:bg-brand-700 active:scale-[0.94]";

const NAVBAR_COMPOSE_PILL_CLASSES =
  "hidden w-full nav-expanded:flex min-h-11 cursor-pointer items-center justify-center overflow-visible rounded-full bg-brand-600 font-semibold text-base text-white transition-[transform,background-color] duration-200 hover:bg-brand-700 active:scale-[0.98] nav-compact:py-2 min-[1440px]:py-2.5";

const iconClass = "size-6 shrink-0";

const useResolvedComposerDestination = (
  feed?: string
): { feed?: string; group?: string } => {
  const { routeComposerFeed, routeComposerGroup } = useComposerRouteFeedStore();

  return {
    feed: feed ?? routeComposerFeed,
    group: feed ? undefined : routeComposerGroup
  };
};

const useShouldShowMobileComposeFab = (): boolean => {
  const { pathname } = useLocation();
  const { currentAccount } = useAccountStore();

  // Guests already have the inline join row on Home and the login tab in the
  // mobile bottom bar; a floating compose FAB on top of feed media only adds
  // a competing CTA that occludes charts and attachments while reading.
  if (!currentAccount) {
    return false;
  }

  if (pathname === "/" || isGroupPagePath(pathname)) {
    return true;
  }

  const profileRoute = parseProfileRouteParams(pathname);

  if (!profileRoute) {
    return false;
  }

  return accountMatchesProfileRoute(currentAccount, profileRoute);
};

const useOpenComposer = (feed?: string) => {
  const { currentAccount } = useAccountStore();
  const resolved = useResolvedComposerDestination(feed);
  const { openComposeModal } = useNewPostModalStore();
  const { setShowAuthModal } = useAuthModalStore();

  return (event?: MouseEvent<HTMLButtonElement>) => {
    event?.stopPropagation();

    if (!currentAccount) {
      setShowAuthModal(true, "signup");
      return;
    }

    umami.track("open_composer");
    hapticSelection();
    window.setTimeout(() => {
      openComposeModal({ feed: resolved.feed, group: resolved.group });
    }, 0);
  };
};

export const NavbarNewPostComposeButton = memo(() => {
  const { t } = useLocale();
  const composeHintId = useId();
  const handleOpenComposer = useOpenComposer();
  const { currentAccount } = useAccountStore();
  const { setShowAuthModal } = useAuthModalStore();
  const { setScreen: setSignupScreen } = useSignupStore();
  const { iconRef, playFromFocus, playFromPointer } = useNavIconPlayback(false);
  // A visitor has nothing to post with, so the rail's compose button says what
  // it does and opens the invitation; the invitation itself stays on the page.
  const label = t("navbar.createPost");

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    iconRef.current?.play();

    if (!currentAccount) {
      event.stopPropagation();
      hapticSelection();
      try {
        umami.track("open_signup", { surface: "navbar_compose" });
      } catch {
        //
      }
      setSignupScreen("choose");
      setShowAuthModal(true, "signup");
      return;
    }

    handleOpenComposer(event);
  };

  return (
    <>
      <span className="sr-only" id={composeHintId}>
        {t("common.accessibility.createPostHint")}
      </span>
      <button
        aria-describedby={composeHintId}
        aria-label={label}
        className={NAVBAR_COMPOSE_PILL_CLASSES}
        data-prefetch-composer={currentAccount ? "" : undefined}
        onClick={handleClick}
        type="button"
      >
        <span className="descender-safe">{label}</span>
      </button>
      <div className={NAV_COLLAPSED_ONLY}>
        <StaticTooltip className={NAV_RAIL_SLOT} collapsedOnly content={label}>
          <button
            aria-describedby={composeHintId}
            aria-label={label}
            className={NAVBAR_BTN_CLASSES}
            data-prefetch-composer={currentAccount ? "" : undefined}
            onClick={handleClick}
            onFocus={playFromFocus}
            onPointerEnter={playFromPointer}
            type="button"
          >
            <AnimatedIcon name="create" ref={iconRef}>
              <NavMotionGlyph className={iconClass} iconKey="create" />
            </AnimatedIcon>
          </button>
        </StaticTooltip>
      </div>
    </>
  );
});

NavbarNewPostComposeButton.displayName = "NavbarNewPostComposeButton";

const NewPostFloatingAction: FC<NewPostFloatingActionProps> = ({
  feed: feedProp
}) => {
  const { t } = useLocale();
  const composeHintId = useId();
  const { currentAccount } = useAccountStore();
  const { pathname } = useLocation();
  const isHomeRoute = pathname === "/";
  const handleOpenComposer = useOpenComposer(feedProp);
  const shouldShow = useShouldShowMobileComposeFab();
  const { isHomeComposePromptVisible } = useHomeComposePromptVisibilityStore();
  const [hiddenWhileScrolling, setHiddenWhileScrolling] = useState(false);
  const { iconRef, playFromPointer } = useNavIconPlayback(false);
  // The feed's inline compose row is the create affordance while it is on
  // screen; while scrolling down, the FAB also yields so it never covers media.
  const isHidden = isHomeRoute
    ? isHomeComposePromptVisible || hiddenWhileScrolling
    : hiddenWhileScrolling;

  useEffect(() => {
    if (!shouldShow) {
      return;
    }

    const node = document.querySelector(".main-scroll-column");
    if (!(node instanceof HTMLElement)) {
      return;
    }

    let lastTop = node.scrollTop;

    const handleScroll = () => {
      const nextTop = node.scrollTop;
      const delta = nextTop - lastTop;
      lastTop = nextTop;

      if (Math.abs(delta) < 6) {
        return;
      }

      setHiddenWhileScrolling((isHidden) => {
        if (nextTop < 48) {
          return false;
        }

        if (delta > 8) {
          return true;
        }

        if (delta < -8) {
          return false;
        }

        return isHidden;
      });
    };

    node.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      node.removeEventListener("scroll", handleScroll);
    };
  }, [isHomeRoute, shouldShow]);

  if (!shouldShow) {
    return null;
  }

  return (
    <>
      <span className="sr-only" id={composeHintId}>
        {t("common.accessibility.createPostHint")}
      </span>
      <button
        aria-describedby={composeHintId}
        aria-hidden={isHidden || undefined}
        aria-label={t("navbar.createPost")}
        className={cn(
          FAB_MOBILE_BASE_CLASSES,
          isHidden && "pointer-events-none translate-y-3 opacity-0",
          currentAccount
            ? MOBILE_FAB_BOTTOM_CLASS
            : MOBILE_FAB_ABOVE_GUEST_BAR_CLASS
        )}
        data-prefetch-composer={currentAccount ? "" : undefined}
        onClick={(event) => {
          iconRef.current?.play();
          handleOpenComposer(event);
        }}
        onPointerEnter={playFromPointer}
        tabIndex={isHidden ? -1 : undefined}
        type="button"
      >
        <AnimatedIcon name="create" ref={iconRef}>
          <NavMotionGlyph className={iconClass} iconKey="create" />
        </AnimatedIcon>
      </button>
    </>
  );
};

export default memo(NewPostFloatingAction);
