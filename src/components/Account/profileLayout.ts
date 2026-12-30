/** Unified profile shell: cover, details, tabs, and feed share one surface. */
export const PROFILE_PAGE_SHELL_CLASS =
  "overflow-x-clip overflow-y-hidden border-border-default bg-surface-raised rounded-none border-y md:rounded-control md:border md:rounded-t-none md:border-t-0 md:border-r-0";

export const PROFILE_SHELL_CLASS =
  "overflow-x-clip overflow-y-hidden border-border-default bg-surface-raised md:rounded-b-control md:border md:border-t-0 md:border-r-0";

/** Profile column. Identity, tabs and feed are one card, so this only spaces
 *  the screen-reader breadcrumbs that trail them. */
export const PROFILE_PAGE_STACK_CLASS = "space-y-5";

/** Profile cards: edge-to-edge on mobile, rounded island on md+. The vertical
 *  hairline is desktop-only: on a phone it drew a 1px gutter down both screen
 *  edges and kept the cover from reaching the sides. `clip`, not `hidden`: a
 *  hidden box counts as a scroller, and the tabs could not stick in it. */
export const PROFILE_PAGE_CARD_CLASS =
  "overflow-clip max-md:rounded-none max-md:border-x-0 max-md:ring-0";

/** Profile surface: cover, details, tabs and feed share one ring. Square top
 *  so the cover sits flush under the sticky header. */
export const PROFILE_PAGE_IDENTITY_CARD_CLASS = `${PROFILE_PAGE_CARD_CLASS} border-t-0 md:rounded-t-none`;

export const PROFILE_COVER_CLASS = "rounded-none md:rounded-none";

/** The posts' own gutters, so bio, tabs and feed share one left edge. */
export const PROFILE_DETAILS_CLASS = "px-4 pb-5 sm:px-5";

export const PROFILE_AVATAR_CLASS =
  "size-20 cursor-pointer rounded-avatar bg-surface-inset ring-4 ring-surface-raised min-[360px]:size-24 sm:size-28";

export const PROFILE_AVATAR_OVERLAP_CLASS =
  "relative -mt-10 size-20 shrink-0 min-[360px]:-mt-12 min-[360px]:size-24 sm:-mt-14 sm:size-28";

/** The tabs stay under the page header (its row and hairline) while the feed
 *  scrolls. On a phone the header slides away and the tabs follow its edge. */
export const PROFILE_TABS_BAR_CLASS =
  "sticky top-[45px] z-sticky border-border-subtle border-b bg-surface-raised px-4 sm:px-5 md:top-[52px]";
