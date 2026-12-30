import cx from "@/helpers/cx";

/**
 * Flush bottom nav height: 44px tab row + 8px chrome padding + 1px top border,
 * plus the home indicator inset. The old value only counted the 44px tab row,
 * so anything anchored above the bar (toasts, FABs) sat 9px inside it.
 * Keep in sync with BottomNavigation (`py-1` + `min-h-11` + `border-t`).
 */
const MOBILE_BOTTOM_NAV_HEIGHT = "0.5625rem";
export const MOBILE_BOTTOM_NAV_OFFSET_CSS = `calc(2.75rem + ${MOBILE_BOTTOM_NAV_HEIGHT} + env(safe-area-inset-bottom, 0px))`;

/** Invisible mobile dock reserved before BottomNavigation mounts. */
export const MOBILE_CHROME_DOCK_CLASS =
  "pointer-events-none fixed inset-x-0 bottom-0 z-sticky h-[calc(2.75rem+0.5625rem+env(safe-area-inset-bottom,0px))] bg-surface-canvas md:hidden";

const MAIN_COLUMN_MOBILE_BOTTOM_PADDING_CLASS = cx(
  "pb-[calc(2.75rem+0.5625rem+env(safe-area-inset-bottom,0px)+5rem)] md:pb-0"
);

/** Logged-out: clear bottom nav + guest signup/login strip + the FAB above it. */
const MAIN_COLUMN_MOBILE_BOTTOM_PADDING_WITH_GUEST_CLASS = cx(
  "pb-[calc(2.75rem+0.5625rem+env(safe-area-inset-bottom,0px)+8rem)] md:pb-0"
);

export const mainColumnMobileBottomPaddingClass = (isGuest: boolean) =>
  isGuest
    ? MAIN_COLUMN_MOBILE_BOTTOM_PADDING_WITH_GUEST_CLASS
    : MAIN_COLUMN_MOBILE_BOTTOM_PADDING_CLASS;

/** FAB sits just above the bottom nav with a small gap. */
export const MOBILE_FAB_BOTTOM_CLASS =
  "bottom-[calc(2.75rem+0.5625rem+env(safe-area-inset-bottom,0px)+0.5rem)]";

/**
 * When the guest auth bar is visible above the bottom nav, lift the FAB so it
 * does not cover the signup/login actions (~guest bar content + padding).
 */
export const MOBILE_FAB_ABOVE_GUEST_BAR_CLASS =
  "bottom-[calc(2.75rem+0.5625rem+env(safe-area-inset-bottom,0px)+4rem)]";

/**
 * Home feed tab bar and sticky post CardHeader chrome. Keep these equal.
 * Mobile is 40px; md+ keeps the slightly taller desktop bar.
 */
export const STICKY_COLUMN_HEADER_ROW_CLASS =
  "h-11 min-h-11 max-md:[&_*]:min-h-0 md:h-[51px] md:min-h-[51px] [&_li]:h-full";

/** The tab bar under a page's title: 44px, the active name bold. */
export const PAGE_TABS_CLASS = cx(
  "mb-0 min-h-11 w-full min-w-0 border-0",
  "[&_[role=tab]]:min-h-11",
  "[&_[role=tab][aria-selected=true]]:font-bold",
  "[&_[role=tab][aria-selected=true]]:text-text-primary",
  "[&_[role=tab]:not([aria-selected=true])]:transition-colors",
  "transition-colors duration-150 ease-standard hover:text-text-primary",
  "@max-[22rem]:[&_[role=tab]]:px-1",
  "@[22rem]:[&_[role=tab]]:px-1.5"
);

/**
 * What lies under those tabs. Below a short list it still reaches down almost to
 * the bottom bar, so that a swipe to the next tab lands on it: 14rem is the header
 * above and the room the column keeps for the bar, 17rem with the strip a visitor
 * has over it. The shadow carries the white ground on to the foot of the screen
 * without giving the page anything more to scroll.
 */
export const pageTabPanelClass = (isGuest: boolean) =>
  cx(
    "relative overflow-x-clip bg-surface-raised shadow-[0_50dvh_0_0_var(--color-surface-raised)]",
    isGuest
      ? "min-h-[calc(100dvh-17rem-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))]"
      : "min-h-[calc(100dvh-14rem-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))]"
  );

/**
 * Mobile home chrome: top bar (h-11 / 2.75rem, 44px tap rows) plus one tab row
 * (h-11 / 2.75rem). The shimmer and the live header share this so the feed does
 * not jump up.
 */
export const HOME_FEED_HEADER_LOCK_CLASS =
  "max-md:h-[calc(env(safe-area-inset-top,0px)+5.5rem+1px)] max-md:overflow-hidden";

/**
 * Create / comment / quote / edit composer panel. Full bleed with the feed
 * below 796px; 672px from the feed-column lock up. Keep `672` in sync with
 * `LAYOUT_FEED_WIDTH_PX` and `PAGE_FEED_COLUMN_CLASS`.
 */
export const LAYOUT_COMPOSER_FEED_WIDTH_CLASS =
  "w-full min-[796px]:w-[672px] min-[796px]:max-w-[672px]";

/** Feed + gap + sidebar + nav spacer + shell padding; sidebar hidden below this width. */
const LAYOUT_SIDEBAR_MIN_VIEWPORT_PX = 1108;

export const PAGE_SIDEBAR_VISIBLE_QUERY = `(min-width: ${LAYOUT_SIDEBAR_MIN_VIEWPORT_PX}px)`;

/** Matches collapsed/expanded navbar width in the main scroll shell spacer.
 * Shown from `md` (744px, iPad mini portrait) so tablet uses the rail
 * instead of the phone tab bar.
 * Expanded 200px in 960–1107px (when right sidebar is hidden) and 1280–1439px;
 * full 275px from 1440px. Keep in sync with `@custom-variant nav-*` in styles.css.
 */
export const LAYOUT_NAV_SPACER_CLASS =
  "hidden w-[52px] max-w-[52px] shrink-0 md:block nav-compact:w-[200px] nav-compact:max-w-none min-[1440px]:w-[275px] min-[1440px]:max-w-none";

/** Main column width steps (feed-only → feed + sidebar). */
const LAYOUT_MAIN_COLUMN_WIDTH_CLASS = cx(
  "min-[744px]:max-[795px]:w-auto min-[744px]:max-[795px]:min-w-0 min-[744px]:max-[795px]:flex-1",
  "min-[796px]:max-[1107px]:mx-auto min-[796px]:max-[1107px]:w-[672px]",
  "min-[1108px]:max-[1439px]:w-[984px]",
  "min-[1440px]:w-[1004px]"
);

/** Shell width = nav rail + gap + main column + horizontal padding (md:px-5). */
const LAYOUT_SHELL_INTRINSIC_WIDTH_CLASS = cx(
  "min-[796px]:max-[959px]:w-[796px]",
  // 200 nav + 32 gap + 672 feed + 40 px-5 = 944
  "min-[960px]:max-[1107px]:w-[944px]",
  "min-[1108px]:max-[1279px]:w-[1108px]",
  // 200 nav + 32 gap + 984 main + 40 px-5 = 1256
  "min-[1280px]:max-[1439px]:w-[1256px]",
  // 275 nav + 32 gap + 1004 main + 40 px-5 = 1351
  "min-[1440px]:w-[1351px]"
);

/** Navbar + main column shell; full width on mobile, fixed width centered on md+. */
export const LAYOUT_SHELL_CLASS = cx(
  "relative z-local mx-auto flex h-full min-h-0 w-full min-w-0 max-w-full items-stretch gap-x-8 px-0",
  "md:shrink-0 md:px-5",
  LAYOUT_SHELL_INTRINSIC_WIDTH_CLASS
);

/** Main scroll column; explicit width keeps the shell aligned with the fixed Navbar layer. */
export const LAYOUT_MAIN_COLUMN_CLASS = cx(
  "relative min-h-0 min-w-0 w-full shrink-0",
  LAYOUT_MAIN_COLUMN_WIDTH_CLASS
);

/** Fixed-width anchor beside Navbar; mirrors LAYOUT_MAIN_COLUMN width steps exactly. */
export const LAYOUT_FIXED_NAV_SKELETON_CLASS = cx(
  "relative hidden shrink-0 md:block",
  LAYOUT_MAIN_COLUMN_WIDTH_CLASS
);

/** Feed + right sidebar row inside the main scroll column. */
export const PAGE_LAYOUT_ROW_CLASS =
  "flex min-h-0 w-full min-w-0 flex-row items-start gap-x-8";

const PAGE_FEED_COLUMN_CLASS =
  "min-h-0 min-w-0 flex-1 w-full md:mb-5 min-[796px]:w-[672px] min-[796px]:shrink-0 min-[796px]:flex-none";

export const PAGE_FEED_AUTH_STRIP_CLASS =
  "ml-auto w-full px-5 min-[796px]:w-[672px] min-[796px]:px-0";

/**
 * Sidebar column widths in px (match LAYOUT_MAIN_COLUMN math exactly;
 * rem would drift if root font-size ≠ 16).
 * Keep min-[1108px] in sync with LAYOUT_SIDEBAR_MIN_VIEWPORT_PX.
 */
const PAGE_SIDEBAR_WIDTH_CLASS = "w-[280px] min-[1440px]:w-[300px]";

/** Keep min-[1108px] in sync with LAYOUT_SIDEBAR_MIN_VIEWPORT_PX. */
export const PAGE_SIDEBAR_CLASS = cx(
  "no-scrollbar sticky top-0 hidden max-h-screen shrink-0 grow self-start flex-col gap-y-0 overflow-hidden min-[1108px]:flex",
  // `grow` absorbs leftover main-column width so the rail stays flush right.
  PAGE_SIDEBAR_WIDTH_CLASS
);

/** Clips sidebar body; scroll stays in sync with the main column via native overflow. */
export const PAGE_SIDEBAR_MIRROR_CLIP_CLASS =
  "no-scrollbar min-h-0 w-full flex-1 overflow-y-auto overscroll-y-contain";

export const PAGE_SIDEBAR_SEARCH_CLASS =
  "z-sticky flex min-h-[51px] w-full shrink-0 items-center bg-surface-canvas py-1";

interface PageFeedColumnOptions {
  compactSpacing?: boolean;
  /** Cold navigations only — skip on keep-alive reveal to avoid re-rise flash. */
  enableEnterAnimation?: boolean;
  zeroTopMargin?: boolean;
}

export const pageFeedColumnClass = ({
  compactSpacing = false,
  enableEnterAnimation = true,
  zeroTopMargin = false
}: PageFeedColumnOptions = {}) =>
  cx(PAGE_FEED_COLUMN_CLASS, {
    "mb-12 md:mb-5": compactSpacing,
    "mb-16 md:mb-5": !compactSpacing,
    "mt-0": zeroTopMargin,
    "mt-5 md:mt-0": !zeroTopMargin,
    "page-enter": enableEnterAnimation,
    "space-y-0": compactSpacing,
    "space-y-5": !compactSpacing
  });
