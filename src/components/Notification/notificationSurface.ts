/** One hairline under each, as between two posts. */
export const NOTIFICATION_ROW_CLASS = "relative border-border-subtle border-b";

/** The whole row leads somewhere; what is inside it keeps its own taps. */
export const NOTIFICATION_ROW_BODY_CLASS =
  "pointer-events-none relative [&_a]:pointer-events-auto [&_button]:pointer-events-auto";

/** Answers a pointer as a post in the feed does. */
export const NOTIFICATION_ROW_INTERACTIVE_CLASS =
  "transition-colors duration-150 ease-standard hover:bg-surface-hover/55 active:bg-surface-hover/55 has-[[data-row-target]:focus-visible]:bg-surface-hover/55";

/**
 * The feed's own grid: its gutters, its column of faces, its space before the
 * words. Going from one page to the other, the text stands where it stood.
 */
export const NOTIFICATION_ROW_FRAME_CLASS = "flex gap-3 px-4 py-3 sm:px-5";

export const NOTIFICATION_LEAD_CLASS = "relative w-9 shrink-0 md:w-11";

/** The line of faces over a sentence. */
export const NOTIFICATION_FACES_CLASS =
  "flex h-8 min-w-0 flex-wrap gap-1 overflow-hidden";

export const NOTIFICATION_HEADING_CLASS =
  "flex h-11 items-end px-4 pb-1.5 sm:px-5";
