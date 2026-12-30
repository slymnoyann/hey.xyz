import { isPostDetailOverlayPath } from "@/helpers/navigation/homeKeepAlivePaths";
import { isProfileRoutePath } from "@/helpers/navigation/profileKeepAlivePaths";

const POST_KEEP_ALIVE_ORIGIN_KEY = "hey:post-keep-alive-origin";
const POST_OVERLAY_SCROLL_KEY = "hey:post-keep-alive-overlay-scroll";

export const rememberPostKeepAliveOrigin = (pathname: string): void => {
  if (!isPostDetailOverlayPath(pathname)) {
    return;
  }

  try {
    sessionStorage.setItem(POST_KEEP_ALIVE_ORIGIN_KEY, pathname);
  } catch {
    //
  }
};

export const getPostKeepAliveOriginPathname = (): string => {
  try {
    return sessionStorage.getItem(POST_KEEP_ALIVE_ORIGIN_KEY) ?? "";
  } catch {
    return "";
  }
};

export const clearPostKeepAliveOrigin = (): void => {
  try {
    sessionStorage.removeItem(POST_KEEP_ALIVE_ORIGIN_KEY);
    sessionStorage.removeItem(POST_OVERLAY_SCROLL_KEY);
  } catch {
    //
  }
};

export const parsePostKeepAliveSlug = (
  pathname: string
): string | undefined => {
  const match = pathname.match(/^\/posts\/([^/]+)/);

  return match?.[1];
};

export const shouldActivatePostKeepAlive = (pathname: string): boolean => {
  if (isPostDetailOverlayPath(pathname)) {
    return true;
  }

  if (!isProfileRoutePath(pathname)) {
    return false;
  }

  return isPostDetailOverlayPath(getPostKeepAliveOriginPathname());
};

export const rememberPostOverlayScrollTop = (scrollTop: number): void => {
  if (!Number.isFinite(scrollTop) || scrollTop < 0) {
    return;
  }

  try {
    sessionStorage.setItem(POST_OVERLAY_SCROLL_KEY, String(scrollTop));
  } catch {
    //
  }
};

export const consumePostOverlayScrollTop = (): number | null => {
  try {
    const raw = sessionStorage.getItem(POST_OVERLAY_SCROLL_KEY);

    if (raw == null) {
      return null;
    }

    sessionStorage.removeItem(POST_OVERLAY_SCROLL_KEY);
    const value = Number(raw);

    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
};
