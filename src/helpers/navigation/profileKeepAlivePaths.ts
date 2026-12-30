import { isProfileRoutePathname } from "@/helpers/accountMatchesProfileRoute";
import { isPostDetailOverlayPath } from "@/helpers/navigation/homeKeepAlivePaths";
import { rememberKeepAliveScrollLayer } from "@/helpers/navigation/keepAliveScrollLayer";

const PROFILE_KEEP_ALIVE_ORIGIN_KEY = "hey:profile-keep-alive-origin";

export const isProfileRoutePath = isProfileRoutePathname;

export { parseProfileRouteParams } from "@/helpers/accountMatchesProfileRoute";

export const rememberProfileKeepAliveOrigin = (pathname: string): void => {
  if (!isProfileRoutePathname(pathname)) {
    return;
  }

  try {
    sessionStorage.setItem(PROFILE_KEEP_ALIVE_ORIGIN_KEY, pathname);
    rememberKeepAliveScrollLayer("profile");
  } catch {
    //
  }
};

export const getProfileKeepAliveOriginPathname = (): string => {
  try {
    return sessionStorage.getItem(PROFILE_KEEP_ALIVE_ORIGIN_KEY) ?? "";
  } catch {
    return "";
  }
};

export const clearProfileKeepAliveOrigin = (): void => {
  try {
    sessionStorage.removeItem(PROFILE_KEEP_ALIVE_ORIGIN_KEY);
  } catch {
    //
  }
};

export const shouldActivateProfileKeepAlive = (pathname: string): boolean => {
  if (isProfileRoutePathname(pathname)) {
    return true;
  }

  if (!isPostDetailOverlayPath(pathname)) {
    return false;
  }

  return isProfileRoutePathname(getProfileKeepAliveOriginPathname());
};
