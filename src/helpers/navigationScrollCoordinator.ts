import type { Location, NavigationType } from "react-router";
import { isProfileRoutePathname } from "@/helpers/accountMatchesProfileRoute";
import { hasPendingPopFeedScrollAnchorMatching } from "@/helpers/feedScrollAnchor";
import { shouldPreserveMainColumnScrollUnderOverlay } from "@/helpers/navigation/detailOverlayScrollPort";
import { hasHomeKeepAliveOrigin } from "@/helpers/navigation/homeKeepAlivePaths";
import { getProfileKeepAliveOriginPathname } from "@/helpers/navigation/profileKeepAlivePaths";
import { ScrollStateRepository } from "@/helpers/scroll/ScrollStateRepository";

export const ScrollAuthority = {
  FEED_ANCHOR: "feed-anchor",
  HISTORY_POP: "history-pop",
  LAYOUT_RESET: "layout-reset",
  /** Keep-alive feed scroll stays put; active page uses the detail overlay port. */
  OVERLAY_PRESERVE: "overlay-preserve",
  /** Another tab of the same page; the page itself puts the reader there. */
  TAB_PLACE: "tab-place"
} as const;

export type ScrollAuthorityValue =
  (typeof ScrollAuthority)[keyof typeof ScrollAuthority];

/**
 * Pages whose feed restores itself, with the prefix of their feed keys. Every
 * other page (/notifications too) gets the plain saved offset.
 */
const FEED_KEY_PREFIXES: [
  isPage: (pathname: string) => boolean,
  prefixes: string[]
][] = [
  [(path) => path === "/", ["window-feed:home", "home-feed-"]],
  [(path) => path === "/bookmarks", ["window-feed:bookmarks"]],
  [(path) => path.startsWith("/search"), ["window-feed:search-"]],
  [(path) => path.startsWith("/g/"), ["window-feed:group-"]],
  [
    (path) => path.startsWith("/u/") || path.startsWith("/account/"),
    ["window-feed:profile-"]
  ]
];

const isFeedKeyOfPage = (pathname: string, virtuaCacheKey: string): boolean =>
  FEED_KEY_PREFIXES.some(
    ([isPage, prefixes]) =>
      isPage(pathname) &&
      prefixes.some((prefix) => virtuaCacheKey.startsWith(prefix))
  );

const hasPendingFeedAnchorForPathname = (pathname: string): boolean =>
  hasPendingPopFeedScrollAnchorMatching((virtuaCacheKey) =>
    isFeedKeyOfPage(pathname, virtuaCacheKey)
  );

/** The router gives this key to the first entry of every page load. */
const FIRST_ENTRY_KEY = "default";

/**
 * What a history entry's scroll offset is saved under. With the bare key, a
 * profile opened by a link started where the reader had left the home feed.
 */
export const layoutScrollKey = ({
  key,
  pathname
}: Pick<Location, "key" | "pathname">): string =>
  key === FIRST_ENTRY_KEY ? `${key}:${pathname}` : key;

/** A new visit starts at the top, also in a tab that was on this page before. */
export const forgetLandingScroll = (pathname: string): void => {
  ScrollStateRepository.remove(
    "layout",
    layoutScrollKey({ key: FIRST_ENTRY_KEY, pathname })
  );

  for (const virtuaCacheKey of ScrollStateRepository.listKeys("feed-anchor")) {
    if (isFeedKeyOfPage(pathname, virtuaCacheKey)) {
      ScrollStateRepository.remove("feed-anchor", virtuaCacheKey);
    }
  }
};

/**
 * Home and profile tabs write themselves into the query. Each tab keeps its own
 * place (useFeedTabPlace), so that change must not send the page to its top.
 * The very same address again still does: a tap on the page's own link.
 */
export const isFeedTabChange = (
  previous: Pick<Location, "pathname" | "search"> | null,
  next: Pick<Location, "pathname" | "search">,
  navigationType: NavigationType
): boolean =>
  navigationType === "REPLACE" &&
  previous?.pathname === next.pathname &&
  previous.search !== next.search &&
  (next.pathname === "/" || isProfileRoutePathname(next.pathname));

interface ResolveLayoutScrollAuthorityInput {
  isTabChange?: boolean;
  navigationType: NavigationType;
  pathname: string;
}

export const resolveLayoutScrollAuthority = ({
  isTabChange = false,
  navigationType,
  pathname
}: ResolveLayoutScrollAuthorityInput): ScrollAuthorityValue => {
  if (isTabChange) {
    return ScrollAuthority.TAB_PLACE;
  }

  if (navigationType === "POP") {
    if (hasPendingFeedAnchorForPathname(pathname)) {
      return ScrollAuthority.FEED_ANCHOR;
    }

    // Keep-alive feeds own POP restore — do not let layout history-pop fight them.
    if (pathname === "/" && hasHomeKeepAliveOrigin()) {
      return ScrollAuthority.FEED_ANCHOR;
    }

    if (
      isProfileRoutePathname(pathname) &&
      getProfileKeepAliveOriginPathname() === pathname
    ) {
      return ScrollAuthority.FEED_ANCHOR;
    }

    return ScrollAuthority.HISTORY_POP;
  }

  // Soft detail overlay: leave the main column scrollTop alone for keep-alive.
  if (shouldPreserveMainColumnScrollUnderOverlay(pathname)) {
    return ScrollAuthority.OVERLAY_PRESERVE;
  }

  // PUSH/REPLACE: non-overlay pages must start at top.
  return ScrollAuthority.LAYOUT_RESET;
};

export const shouldUseProfileScrollReset = (
  pathname: string,
  navigationType: NavigationType
): boolean => isProfileRoutePathname(pathname) && navigationType !== "POP";

export const trackScrollAuthority = (authority: ScrollAuthorityValue): void => {
  try {
    umami.track("nav_scroll_authority", { authority });
  } catch {
    //
  }
};
