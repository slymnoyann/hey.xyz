/**
 * Which skeleton shape a lazy route should show while its chunk loads.
 *
 * The families come from measured page heights: grouped settings rows, feed
 * rows, card stacks, and prose pages are far enough apart that one generic
 * skeleton either overstates a short page or understates a long one.
 */
export type RouteSkeletonFamily = "cards" | "feed" | "form" | "prose";

const FEED_PATHS = new Set([
  "/bookmarks",
  "/community",
  "/connect",
  "/messages",
  "/my-community",
  "/notifications",
  "/search"
]);

const PROSE_PATHS = new Set([
  "/bot",
  "/copyright",
  "/developer",
  "/embed",
  "/guidelines",
  "/how-it-works",
  "/privacy",
  "/social-payment",
  "/support",
  "/terms"
]);

const CARDS_PATHS = new Set([
  "/analytics",
  "/leaderboard",
  "/premium",
  "/referral",
  "/social-payment/leaderboard",
  "/stock",
  "/user-rewards",
  "/wallet"
]);

/** Followers / following lists on profiles and accounts. */
const GRAPH_LIST_PATH = /^\/(?:account|u)\/[^/]+\/(?:followers|following)$/;
/** Members / managers lists on groups. */
const GROUP_GRAPH_LIST_PATH = /^\/g\/[^/]+\/(?:members|managers)$/;
/** Account settings and group settings are grouped rows, not feeds. */
const SETTINGS_PATH = /^\/(?:settings(?:\/.*)?|g\/[^/]+\/settings(?:\/.*)?)$/;
const BRIDGE_PATH = /^\/bridge(?:\/.*)?$/;

const normalizePath = (pathname: string): string => {
  if (pathname.length <= 1) {
    return pathname;
  }

  return pathname.replace(/\/+$/, "");
};

export const resolveRouteSkeletonFamily = (
  pathname: string
): RouteSkeletonFamily => {
  const path = normalizePath(pathname || "/");

  // Settings must win before the feed matchers: `/settings` is a grouped list.
  if (SETTINGS_PATH.test(path)) {
    return "form";
  }

  if (FEED_PATHS.has(path)) {
    return "feed";
  }

  if (GRAPH_LIST_PATH.test(path) || GROUP_GRAPH_LIST_PATH.test(path)) {
    return "feed";
  }

  if (PROSE_PATHS.has(path)) {
    return "prose";
  }

  if (CARDS_PATHS.has(path) || BRIDGE_PATH.test(path)) {
    return "cards";
  }

  // Unknown paths get the neutral stack: it stays short and never overstates.
  return "cards";
};
