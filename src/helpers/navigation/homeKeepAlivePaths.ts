import { isProfileRoutePathname } from "@/helpers/accountMatchesProfileRoute";
import { isGroupDetailOverlayPath } from "@/helpers/isGroupPagePath";
import { rememberKeepAliveScrollLayer } from "@/helpers/navigation/keepAliveScrollLayer";

const POST_DETAIL_PATH = /^\/posts\/[^/]+(?:\/quotes)?\/?$/;
const HOME_KEEP_ALIVE_ORIGIN_KEY = "hey:home-keep-alive-origin";
const HOME_KEEP_ALIVE_HISTORY_IDX_KEY = "hey:home-keep-alive-history-idx";

const readHistoryStateIdx = (): number | null => {
  try {
    const idx = (globalThis.window?.history?.state as { idx?: unknown } | null)
      ?.idx;

    return typeof idx === "number" && Number.isFinite(idx) ? idx : null;
  } catch {
    return null;
  }
};

export const isPostDetailOverlayPath = (pathname: string): boolean =>
  POST_DETAIL_PATH.test(pathname);

export const isHomeRoutePath = (pathname: string): boolean => pathname === "/";

export const rememberHomeKeepAliveOrigin = (pathname: string): void => {
  if (!isHomeRoutePath(pathname)) {
    return;
  }

  try {
    sessionStorage.setItem(HOME_KEEP_ALIVE_ORIGIN_KEY, "/");
    const historyIdx = readHistoryStateIdx();
    if (historyIdx != null) {
      sessionStorage.setItem(
        HOME_KEEP_ALIVE_HISTORY_IDX_KEY,
        String(historyIdx)
      );
    } else {
      sessionStorage.removeItem(HOME_KEEP_ALIVE_HISTORY_IDX_KEY);
    }
    rememberKeepAliveScrollLayer("home");
  } catch {
    //
  }
};

export const hasHomeKeepAliveOrigin = (): boolean => {
  try {
    return sessionStorage.getItem(HOME_KEEP_ALIVE_ORIGIN_KEY) === "/";
  } catch {
    return false;
  }
};

/**
 * True only when `history.back()` will actually land on `/` rather than an
 * intermediate overlay (e.g. `/` → `/u/alice` → `/u/bob`). Falls back to true
 * when React Router's `history.state.idx` is unavailable.
 */
export const isDirectOverlayChildOfHome = (): boolean => {
  if (!hasHomeKeepAliveOrigin()) {
    return false;
  }

  try {
    const saved = sessionStorage.getItem(HOME_KEEP_ALIVE_HISTORY_IDX_KEY);
    if (saved == null) {
      return true;
    }

    const originIdx = Number(saved);
    const currentIdx = readHistoryStateIdx();

    if (!Number.isFinite(originIdx) || currentIdx == null) {
      return true;
    }

    return currentIdx === originIdx + 1;
  } catch {
    return true;
  }
};

export const clearHomeKeepAliveOrigin = (): void => {
  try {
    sessionStorage.removeItem(HOME_KEEP_ALIVE_ORIGIN_KEY);
    sessionStorage.removeItem(HOME_KEEP_ALIVE_HISTORY_IDX_KEY);
  } catch {
    //
  }
};

/**
 * Keep Home mounted (hidden) under post detail, profile, or community when
 * navigation started from `/`, matching PersistentProfileLayer keep-alive.
 */
export const shouldActivateHomeKeepAlive = (pathname: string): boolean => {
  if (isHomeRoutePath(pathname)) {
    return true;
  }

  if (!hasHomeKeepAliveOrigin()) {
    return false;
  }

  if (isPostDetailOverlayPath(pathname)) {
    return true;
  }

  if (isGroupDetailOverlayPath(pathname)) {
    return true;
  }

  return isProfileRoutePathname(pathname);
};

export const isHomeKeepAliveOverlayPath = (pathname: string): boolean =>
  isHomeRoutePath(pathname) ||
  isPostDetailOverlayPath(pathname) ||
  isGroupDetailOverlayPath(pathname) ||
  isProfileRoutePathname(pathname);
