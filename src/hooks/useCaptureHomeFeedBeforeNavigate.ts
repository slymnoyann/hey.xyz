import { useCallback } from "react";
import { useActiveScrollContainerRef } from "@/context/DetailOverlayScrollRefContext";
import { isGroupDetailOverlayPath } from "@/helpers/isGroupPagePath";
import { getActiveHomeFeedKey } from "@/helpers/navigation/activeHomeFeedKey";
import { getActiveProfileFeedKey } from "@/helpers/navigation/activeProfileFeedKey";
import {
  captureVisibleFeedAnchorFromColumn,
  homeTabVirtuaCacheKey
} from "@/helpers/navigation/captureVisibleFeedAnchor";
import {
  isHomeRoutePath,
  isPostDetailOverlayPath,
  rememberHomeKeepAliveOrigin
} from "@/helpers/navigation/homeKeepAlivePaths";
import {
  rememberPostKeepAliveOrigin,
  rememberPostOverlayScrollTop
} from "@/helpers/navigation/postKeepAlivePaths";
import {
  clearProfileKeepAliveOrigin,
  isProfileRoutePath,
  rememberProfileKeepAliveOrigin
} from "@/helpers/navigation/profileKeepAlivePaths";
import { homeTabStore } from "@/store/persisted/useHomeTabStore";

const useCaptureHomeFeedBeforeNavigate = () => {
  const activeScrollContainerRef = useActiveScrollContainerRef();

  return useCallback(
    (targetPath: string) => {
      const colEl = activeScrollContainerRef?.current;

      if (!colEl || typeof window === "undefined") {
        return;
      }

      // Read live pathname and tab lazily on click so every PostWrapper,
      // AccountLink, PostLink, and GroupLink avoids subscribing to route/tab state.
      const pathname = window.location.pathname;
      const isHomeOverlayTarget =
        isPostDetailOverlayPath(targetPath) ||
        isProfileRoutePath(targetPath) ||
        isGroupDetailOverlayPath(targetPath);

      if (isHomeRoutePath(pathname) && isHomeOverlayTarget) {
        clearProfileKeepAliveOrigin();
        rememberHomeKeepAliveOrigin(pathname);

        const homeCacheKey =
          getActiveHomeFeedKey() ??
          homeTabVirtuaCacheKey(homeTabStore.getState().feedType);

        if (homeCacheKey) {
          captureVisibleFeedAnchorFromColumn(homeCacheKey, colEl);
        }
        return;
      }

      if (isPostDetailOverlayPath(pathname) && isProfileRoutePath(targetPath)) {
        rememberPostKeepAliveOrigin(pathname);
        rememberPostOverlayScrollTop(colEl.scrollTop);
        return;
      }

      if (!isPostDetailOverlayPath(targetPath)) {
        return;
      }

      if (!isProfileRoutePath(pathname)) {
        return;
      }

      rememberProfileKeepAliveOrigin(pathname);

      // The mounted feed publishes its own key, so this works for
      // `/u/:username` where the address is absent from the path.
      const profileCacheKey = getActiveProfileFeedKey();

      if (!profileCacheKey) {
        return;
      }

      captureVisibleFeedAnchorFromColumn(profileCacheKey, colEl);
    },
    [activeScrollContainerRef]
  );
};

export default useCaptureHomeFeedBeforeNavigate;
