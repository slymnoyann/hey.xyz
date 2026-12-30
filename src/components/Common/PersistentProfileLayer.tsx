import {
  type ComponentType,
  lazy,
  memo,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore
} from "react";
import { useLocation } from "react-router";
import AccountPageShimmer from "@/components/Account/Shimmer";
import { ProfileKeepAliveProvider } from "@/context/ProfileKeepAliveContext";
import cn from "@/helpers/cn";
import { afterNextFrame } from "@/helpers/navigation/afterNextFrame";
import { blurFocusedDescendant } from "@/helpers/navigation/blurFocusedDescendant";
import {
  getScrollPreserveKeepAliveLayer,
  resolveDetailOverlayPortContent
} from "@/helpers/navigation/detailOverlayScrollPort";
import { isPostDetailOverlayPath } from "@/helpers/navigation/homeKeepAlivePaths";
import { COVERED_LAYER_CLASS } from "@/helpers/navigation/pageSlide";
import {
  clearProfileKeepAliveOrigin,
  getProfileKeepAliveOriginPathname,
  isProfileRoutePath,
  parseProfileRouteParams,
  shouldActivateProfileKeepAlive
} from "@/helpers/navigation/profileKeepAlivePaths";
import {
  getPreloadedViewAccount,
  preloadViewAccountChunk,
  subscribeViewAccountPreload
} from "@/helpers/preloadViewAccountChunk";
import useDeferredOverlayCover from "@/hooks/useDeferredOverlayCover";
import useStickyPreloadedComponent from "@/hooks/useStickyPreloadedComponent";

const LazyViewAccount = lazy(() => import("@/components/Account"));

export const ProfileRoutePlaceholder = (): null => null;

interface PersistentProfileLayerProps {
  /** Render inside the detail overlay scrollport (active profile over home). */
  forceOverlayPort?: boolean;
}

const PersistentProfileLayer = ({
  forceOverlayPort = false
}: PersistentProfileLayerProps = {}) => {
  const { pathname } = useLocation();
  const layerRef = useRef<HTMLDivElement>(null);
  const isProfileRoute = isProfileRoutePath(pathname);
  const [hideFromA11y, setHideFromA11y] = useState(!isProfileRoute);
  // Derived, so coming back clears it in the same commit as the cover.
  const isHiddenFromA11y = hideFromA11y && !isProfileRoute;
  const shouldKeepAlive = shouldActivateProfileKeepAlive(pathname);
  const overlayPort = resolveDetailOverlayPortContent(pathname);
  const preserveScroll =
    getScrollPreserveKeepAliveLayer(pathname) === "profile";
  const shouldCoverKeepAlive = !isProfileRoute && preserveScroll;
  const isVisuallyCovered = useDeferredOverlayCover(shouldCoverKeepAlive);
  const isCollapsedKeepAlive = !isProfileRoute && !preserveScroll;
  const PreloadedViewAccount = useSyncExternalStore(
    subscribeViewAccountPreload,
    getPreloadedViewAccount,
    () => null
  );

  const skipForOverlayPort = overlayPort === "profile" && !forceOverlayPort;
  const skipForHomeUnderlay =
    overlayPort === "post" &&
    !forceOverlayPort &&
    getScrollPreserveKeepAliveLayer(pathname) === "home";

  const profilePathname = isProfileRoute
    ? pathname
    : getProfileKeepAliveOriginPathname();
  const profileRoute = parseProfileRouteParams(profilePathname);
  const hasProfileRoute = Boolean(
    profileRoute?.address || profileRoute?.username
  );
  const shouldRenderLayer =
    !skipForOverlayPort &&
    !skipForHomeUnderlay &&
    shouldKeepAlive &&
    hasProfileRoute;
  const ViewAccount = useStickyPreloadedComponent(
    PreloadedViewAccount,
    LazyViewAccount,
    shouldRenderLayer && Boolean(profileRoute)
  ) as ComponentType<{
    keepAliveAddress?: string;
    keepAliveUsername?: string;
  }>;

  useEffect(() => {
    if (isProfileRoute || isPostDetailOverlayPath(pathname)) {
      return;
    }

    clearProfileKeepAliveOrigin();
  }, [isProfileRoute, pathname]);

  // Blur before aria-hidden so Chrome does not warn about focused descendants.
  useLayoutEffect(() => {
    if (isProfileRoute) {
      setHideFromA11y(false);
      return;
    }

    // With the cover's own frame: blurring and `inert` each restyle the whole
    // layer, and inside the navigation commit that came on top of the cover's.
    return afterNextFrame(() => {
      blurFocusedDescendant(layerRef.current);
      setHideFromA11y(true);
    });
  }, [isProfileRoute]);

  // Cold deep-links: start ViewAccount during render so Suspense → shell is short.
  if (shouldRenderLayer && isProfileRoute) {
    preloadViewAccountChunk({ force: true });
  }

  useEffect(() => {
    if (!shouldRenderLayer || !isProfileRoute) {
      return;
    }

    preloadViewAccountChunk({ force: true });
  }, [isProfileRoute, shouldRenderLayer]);

  const routeAddress = profileRoute?.address;
  const routeUsername = profileRoute?.username;
  // One element per input, as in PersistentPostLayer: a re-render that hands
  // the still-dehydrated boundary new children (the preload store fires just
  // as the account chunk lands) makes React drop the server HTML and render
  // the profile again on the client.
  const content = useMemo(() => {
    const accountNode = (
      <ViewAccount
        keepAliveAddress={routeAddress}
        keepAliveUsername={routeUsername}
      />
    );

    return ViewAccount !== LazyViewAccount ? (
      accountNode
    ) : (
      <Suspense
        fallback={
          isProfileRoute ? (
            <AccountPageShimmer
              address={routeAddress}
              username={routeUsername}
            />
          ) : null
        }
      >
        {accountNode}
      </Suspense>
    );
  }, [ViewAccount, isProfileRoute, routeAddress, routeUsername]);

  if (!shouldRenderLayer || !profileRoute) {
    return null;
  }

  return (
    <ProfileKeepAliveProvider isProfileVisible={isProfileRoute}>
      <div
        aria-hidden={isHiddenFromA11y}
        className={cn(
          "[contain:layout_style]",
          shouldCoverKeepAlive && "pointer-events-none",
          isVisuallyCovered && COVERED_LAYER_CLASS
        )}
        hidden={isCollapsedKeepAlive}
        inert={isHiddenFromA11y}
        ref={layerRef}
      >
        {content}
      </div>
    </ProfileKeepAliveProvider>
  );
};

export default memo(PersistentProfileLayer);
