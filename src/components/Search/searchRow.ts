import cn from "@/helpers/cn";

/**
 * People, communities and earlier searches stand in one kind of row: a 44px
 * picture, two lines beside it, and what can be done with it on the right.
 */
export const SEARCH_ROW_CLASS = cn(
  "relative transition-colors duration-150 ease-standard",
  "hover:bg-surface-hover active:bg-surface-hover has-[[data-row-target]:focus-visible]:bg-surface-hover"
);

/** The link lies under the row from edge to edge; buttons keep their own taps. */
export const SEARCH_ROW_TARGET_CLASS =
  "absolute inset-0 cursor-pointer outline-none";

export const SEARCH_ROW_BODY_CLASS = cn(
  "pointer-events-none relative flex gap-3 px-4 py-3 sm:px-5",
  "[&_a]:pointer-events-auto [&_button]:pointer-events-auto"
);

/** Name and second line, centred on the picture; the button beside them. */
export const SEARCH_ROW_HEAD_CLASS = "flex min-h-11 items-center gap-3";

export const SEARCH_ROW_NAME_CLASS =
  "font-bold text-base text-text-primary leading-snug tracking-tight";

export const SEARCH_ROW_META_CLASS =
  "truncate text-sm text-text-secondary leading-snug";

/** What they say about themselves: two lines, so that rows stay even. */
export const SEARCH_ROW_TEXT_CLASS =
  "mt-0.5 line-clamp-2 wrap-anywhere text-sm text-text-primary leading-snug";
