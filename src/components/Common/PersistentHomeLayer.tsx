import {
  lazy,
  memo,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import { Outlet, useLocation } from "react-router";
import RouteShellShimmer from "@/components/Shared/RouteShellShimmer";
import HomePageShimmer from "@/components/Shared/Shimmer/HomePageShimmer";
import { HomeKeepAliveProvider } from "@/context/HomeKeepAliveContext";
import cn from "@/helpers/cn";
import { afterNextFrame } from "@/helpers/navigation/afterNextFrame";
import { blurFocusedDescendant } from "@/helpers/navigation/blurFocusedDescendant";
import { getScrollPreserveKeepAliveLayer } from "@/helpers/navigation/detailOverlayScrollPort";
import {
  clearHomeKeepAliveOrigin,
  isHomeKeepAliveOverlayPath,
  isHomeRoutePath,
  shouldActivateHomeKeepAlive
} from "@/helpers/navigation/homeKeepAlivePaths";
import { COVERED_LAYER_CLASS } from "@/helpers/navigation/pageSlide";
import {
  type RouteSkeletonFamily,
  resolveRouteSkeletonFamily
} from "@/helpers/routeSkeletonFamily";
import useDeferredOverlayCover from "@/hooks/useDeferredOverlayCover";
import useDelayedPending from "@/hooks/useDelayedPending";

const Home = lazy(() => import("@/components/Home"));

export const HomeRoutePlaceholder = (): null => null;

const PersistentHomeLayer = () => {
  const { pathname } = useLocation();
  const layerRef = useRef<HTMLDivElement>(null);
  const isHomeRoute = isHomeRoutePath(pathname);
  const [hideFromA11y, setHideFromA11y] = useState(!isHomeRoute);
  // Derived, so coming back clears it in the same commit as the cover.
  const isHiddenFromA11y = hideFromA11y && !isHomeRoute;
  const shouldKeepAlive = shouldActivateHomeKeepAlive(pathname);
  const preserveScroll = getScrollPreserveKeepAliveLayer(pathname) === "home";
  // Full-width post/profile overlay covers home (own sidebar); keep scroll height.
  const shouldCoverKeepAlive = !isHomeRoute && preserveScroll;
  const isVisuallyCovered = useDeferredOverlayCover(shouldCoverKeepAlive);
  const isCollapsedKeepAlive = !isHomeRoute && !preserveScroll;

  useEffect(() => {
    if (isHomeKeepAliveOverlayPath(pathname)) {
      return;
    }

    clearHomeKeepAliveOrigin();
  }, [pathname]);

  // Blur before aria-hidden so Chrome does not warn about focused descendants.
  useLayoutEffect(() => {
    if (isHomeRoute) {
      setHideFromA11y(false);
      return;
    }

    // With the cover's own frame: blurring and `inert` each restyle the whole
    // layer, and inside the navigation commit that came on top of the cover's.
    return afterNextFrame(() => {
      blurFocusedDescendant(layerRef.current);
      setHideFromA11y(true);
    });
  }, [isHomeRoute]);

  if (!shouldKeepAlive) {
    return null;
  }

  return (
    <HomeKeepAliveProvider isHomeVisible={isHomeRoute}>
      <div
        aria-hidden={isHiddenFromA11y || undefined}
        className={cn(
          "[contain:layout_style]",
          shouldCoverKeepAlive && "pointer-events-none",
          // Deferred cover (useDeferredOverlayCover) keeps chrome painted until
          // the overlay commits; no opacity transition — that stacked with VT.
          isVisuallyCovered && COVERED_LAYER_CLASS
        )}
        hidden={isCollapsedKeepAlive}
        inert={isHiddenFromA11y || undefined}
        ref={layerRef}
      >
        <Suspense fallback={isHomeRoute ? <HomePageShimmer /> : null}>
          <Home />
        </Suspense>
      </div>
    </HomeKeepAliveProvider>
  );
};

const DelayedRouteShellShimmer = ({
  family
}: {
  family: RouteSkeletonFamily;
}) => {
  // Chunks are warmed on hover; a fast switch should not flash a skeleton.
  const isVisible = useDelayedPending(true);

  return isVisible ? <RouteShellShimmer family={family} /> : null;
};

export const MainColumnInlineOutlet = () => {
  const { pathname } = useLocation();

  return (
    <Suspense
      fallback={
        <DelayedRouteShellShimmer
          family={resolveRouteSkeletonFamily(pathname)}
        />
      }
    >
      <Outlet />
    </Suspense>
  );
};

export default memo(PersistentHomeLayer);
