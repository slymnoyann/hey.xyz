import { isGroupDetailOverlayPath } from "@/helpers/isGroupPagePath";
import {
  hasHomeKeepAliveOrigin,
  isPostDetailOverlayPath,
  shouldActivateHomeKeepAlive
} from "@/helpers/navigation/homeKeepAlivePaths";
import { getKeepAliveScrollLayer } from "@/helpers/navigation/keepAliveScrollLayer";
import {
  getProfileKeepAliveOriginPathname,
  isProfileRoutePath,
  shouldActivateProfileKeepAlive
} from "@/helpers/navigation/profileKeepAlivePaths";

type DetailOverlayPortContent = "post" | "profile" | "group";

/**
 * When a keep-alive feed sits under post/profile, render the active page in a
 * covering scrollport so the main column can keep its scrollTop (no PUSH snap).
 */
export const resolveDetailOverlayPortContent = (
  pathname: string
): DetailOverlayPortContent | null => {
  if (isPostDetailOverlayPath(pathname)) {
    if (
      shouldActivateHomeKeepAlive(pathname) ||
      shouldActivateProfileKeepAlive(pathname)
    ) {
      return "post";
    }

    return null;
  }

  if (isProfileRoutePath(pathname) && hasHomeKeepAliveOrigin()) {
    return "profile";
  }

  if (isGroupDetailOverlayPath(pathname) && hasHomeKeepAliveOrigin()) {
    return "group";
  }

  return null;
};

export const shouldPreserveMainColumnScrollUnderOverlay = (
  pathname: string
): boolean => resolveDetailOverlayPortContent(pathname) != null;

/** Which keep-alive layer must stay in-flow (invisible) to hold scroll height. */
export const getScrollPreserveKeepAliveLayer = (
  pathname: string
): "home" | "profile" | null => {
  const port = resolveDetailOverlayPortContent(pathname);

  if (!port) {
    return null;
  }

  if (port === "profile" || port === "group") {
    return "home";
  }

  const lastActive = getKeepAliveScrollLayer();
  const canPreserveHome =
    shouldActivateHomeKeepAlive(pathname) && hasHomeKeepAliveOrigin();
  const canPreserveProfile =
    shouldActivateProfileKeepAlive(pathname) &&
    isProfileRoutePath(getProfileKeepAliveOriginPathname());

  // Prefer the most recently activated feed underlay (home→profile→post).
  if (lastActive === "profile" && canPreserveProfile) {
    return "profile";
  }

  if (lastActive === "home" && canPreserveHome) {
    return "home";
  }

  if (canPreserveHome) {
    return "home";
  }

  if (canPreserveProfile) {
    return "profile";
  }

  return null;
};
