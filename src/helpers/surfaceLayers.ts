import cn from "@/helpers/cn";

export const SURFACE_CANVAS_CLASS = "bg-surface-canvas";

/** Chrome bars: white/raised with quiet border for sticky/nav edges. */
export const SURFACE_CHROME_CLASS = "bg-surface-chrome border-border-default";

/** Raised panel fill — pair it with a frame or with elevation, never both. */
export const SURFACE_RAISED_CLASS = "bg-surface-raised";

/**
 * In-flow cards: the sidebar stack, home panels, settings surfaces. One hairline
 * frame, no shadow, and the panel corner (22px) that marks a framed surface.
 * Elevation is reserved for true floats (modal, dropdown, sticky chrome) so a
 * scrolling feed never competes with depth cues.
 */
export const SURFACE_CARD_CLASS = cn(
  SURFACE_RAISED_CLASS,
  "rounded-panel border border-border-default"
);

/**
 * Frosted glass fill shared by sticky headers and mobile bottom chrome. On
 * phones the fill is opaque (`--color-surface-glass` in styles.css) and the
 * blur is off: it re-filtered the feed under every bar on every scroll frame.
 */
export const SURFACE_GLASS_CHROME_CLASS =
  "bg-surface-glass md:backdrop-blur-xl md:backdrop-saturate-150";

export const SURFACE_STICKY_CLASS = `${SURFACE_GLASS_CHROME_CLASS} border-border-default dark:shadow-sticky`;

export const SURFACE_STICKY_SOLID_CLASS = `${SURFACE_GLASS_CHROME_CLASS} shadow-sticky`;

export const SURFACE_STICKY_AFTER_CLASS = "after:bg-surface-glass";

export const SURFACE_INSET_CLASS = "bg-surface-inset";

/**
 * Inset well — a recessed surface *inside* a card: notice boxes, list groups,
 * receipts, progress blocks. A card frames; a well recedes. Named so "a box
 * inside a box" always reads the same and never drifts into a hand-rolled
 * `rounded-control bg-surface-inset` that reaches for a different radius.
 */
export const SURFACE_WELL_CLASS = cn(SURFACE_INSET_CLASS, "rounded-well");

/**
 * The same well inside a sheet or dialog. In the dark those are as light as the
 * well itself, which then could not be seen; it goes down to the canvas instead,
 * like the amount fields beside it.
 */
export const SHEET_WELL_CLASS = cn(
  SURFACE_WELL_CLASS,
  "dark:bg-surface-canvas"
);

/**
 * Feed and list cards are square. A post list sits edge to edge under square
 * sticky chrome, so rounding only its bottom edge left a straight-top /
 * rounded-bottom card.
 *
 * `--radius-none` is 0 now, but the square edge stays an explicit arbitrary
 * value: `Card`'s row variant carries `md:rounded-none` and a nested surface
 * may set its own corner, so the square must win in both directions.
 * Lives here (not in its own helper) because every consumer already imports
 * this module through `Card`; a new file would add a chunk to the post graph.
 */
export const FEED_CARD_SQUARE_CLASS = "rounded-[0px] md:rounded-[0px]";

/** A well that must separate from the card it sits in. */
export const SURFACE_WELL_FRAMED_CLASS = cn(
  SURFACE_WELL_CLASS,
  "border border-border-default"
);

/**
 * Media frame — an image / video / link-preview shell inside a post. It is a
 * well by tone (media sits *in* the row, not on top of it) but takes the card
 * corner, because a 14px button radius on a 600px photo reads as a rounded
 * rectangle rather than a frame.
 */
export const SURFACE_MEDIA_FRAME_CLASS = cn(
  SURFACE_INSET_CLASS,
  "rounded-card border border-border-default"
);

/** Placeholder block while content loads; the well fill, pulsing. */
export const WELL_SHIMMER_CLASS = cn(SURFACE_WELL_CLASS, "animate-pulse");

/**
 * Tab track for segmented controls. The inset well plus a hairline, and
 * `surface-canvas` in dark so the track separates from the card behind it.
 */
export const SEGMENTED_TRACK_CLASS = cn(
  SURFACE_WELL_FRAMED_CLASS,
  "p-0.5 dark:bg-surface-canvas"
);

/**
 * iOS search-field fill: inset well, control-radius corners, 44pt tap row.
 * Dark mode uses fill-control plus a hairline so the field reads against
 * near-black canvas/glass (inset is too close to those plates).
 */
export const SEARCH_FIELD_INSET_CLASS =
  `${SURFACE_INSET_CLASS} min-h-11 rounded-control border-0 shadow-none ring-0 ` +
  "focus-within:border-0 focus-within:shadow-none focus-within:ring-1 focus-within:ring-brand-500/40 " +
  "dark:border-0 dark:bg-fill-control dark:shadow-[inset_0_0_0_1px_var(--color-border-default)] " +
  "dark:focus-within:border-0 dark:focus-within:shadow-[inset_0_0_0_1px_var(--color-border-default)]";

/**
 * Right-rail search wrapper: sits directly on the canvas with no outer card
 * border/padding so the search input renders as one clean surface (matching
 * `/search`) instead of a box inside a box.
 */
export const SIDEBAR_SEARCH_CARD_CLASS = "w-full min-w-0";

/** Single-surface right-rail search pill; 44pt tap row. */
export const SIDEBAR_SEARCH_WELL_CLASS = cn(
  "min-h-11 rounded-full border border-border-default bg-surface-raised shadow-none ring-0",
  "transition-[border-color,background-color,box-shadow] duration-150 ease-standard",
  "hover:border-border-strong focus-within:border-border-strong",
  "focus-within:ring-1 focus-within:ring-brand-500/30",
  "dark:bg-surface-raised dark:shadow-none"
);

/**
 * Hoverable surfaces carry their own transition so a call site cannot forget
 * it; the standard is the transition, not an optional extra.
 */
export const SURFACE_HOVER_CLASS =
  "transition-colors duration-150 ease-standard hover:bg-surface-hover";

export const SURFACE_HOVER_FOCUS_CLASS =
  "transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover";

export const SURFACE_FLOAT_MODAL_CLASS =
  "bg-surface-float-modal shadow-elevated";

export const SURFACE_FLOAT_DROPDOWN_CLASS =
  "bg-surface-float-dropdown shadow-elevated rounded-panel outline-none ring-1 ring-border-default focus:outline-none focus-visible:outline-none";
