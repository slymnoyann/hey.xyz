import {
  type ComponentType,
  lazy,
  memo,
  Suspense,
  useEffect,
  useSyncExternalStore
} from "react";
import { useLocation } from "react-router";
import GroupPageShimmer from "@/components/Group/Shimmer";
import Custom404 from "@/components/Shared/404";
import { isGroupDetailOverlayPath } from "@/helpers/isGroupPagePath";
import { resolveDetailOverlayPortContent } from "@/helpers/navigation/detailOverlayScrollPort";
import {
  getPreloadedViewGroup,
  preloadViewGroupChunk,
  subscribeViewGroupPreload
} from "@/helpers/preloadViewGroupChunk";
import useStickyPreloadedComponent from "@/hooks/useStickyPreloadedComponent";

const LazyViewGroup = lazy(() => import("@/components/Group"));

/**
 * The persistent layer only mounts on `/g/0x…` (40 hex digits). Any other
 * segment matched this route and rendered nothing at all — `/g/notanaddress`
 * was a blank page with no way out — so the route itself answers 404.
 */
export const GroupRoutePlaceholder = () => {
  const { pathname } = useLocation();

  return isGroupDetailOverlayPath(pathname) ? null : <Custom404 />;
};

interface PersistentGroupLayerProps {
  forceOverlayPort?: boolean;
}

const PersistentGroupLayer = ({
  forceOverlayPort = false
}: PersistentGroupLayerProps = {}) => {
  const { pathname } = useLocation();
  const overlayPort = resolveDetailOverlayPortContent(pathname);
  const PreloadedViewGroup = useSyncExternalStore(
    subscribeViewGroupPreload,
    getPreloadedViewGroup,
    () => null
  );

  const shouldMountGroup =
    isGroupDetailOverlayPath(pathname) &&
    !(overlayPort === "group" && !forceOverlayPort);

  const ViewGroup = useStickyPreloadedComponent(
    PreloadedViewGroup,
    LazyViewGroup,
    shouldMountGroup
  ) as ComponentType;

  if (shouldMountGroup) {
    preloadViewGroupChunk({ force: true });
  }

  useEffect(() => {
    if (!shouldMountGroup) {
      return;
    }

    preloadViewGroupChunk({ force: true });
  }, [shouldMountGroup]);

  if (!shouldMountGroup) {
    return null;
  }

  if (ViewGroup !== LazyViewGroup) {
    return <ViewGroup />;
  }

  return (
    <Suspense fallback={<GroupPageShimmer />}>
      <ViewGroup />
    </Suspense>
  );
};

export default memo(PersistentGroupLayer);
