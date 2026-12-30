export type NavRailIconKey =
  | "bookmarks"
  | "bridge"
  | "connect"
  | "groups"
  | "home"
  | "leaderboard"
  | "login"
  | "messages"
  | "notifications"
  | "premium"
  | "profile"
  | "search"
  | "settings"
  | "stock"
  | "wallet";

/** Fixed 24×24px optical box for every rail icon. */
export const NAV_RAIL_ICON_BOX_CLASS = "size-icon-xl";

/** Outline stroke shared across inactive rail icons — matches Heroicons' own
 * 1.5 weight and the bottom navigation, so no surface reads heavier. */
export const NAV_RAIL_ICON_STROKE_CLASS = "stroke-[1.5]";

/** Whole pixels only. Fractional scale blurs the stroke off-retina. */
export const getNavRailIconOpticalClass = (_iconKey: NavRailIconKey): string =>
  "-translate-y-0.5";
