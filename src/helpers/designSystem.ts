/**
 * Design system semantic classes — single source for repeated UI roles.
 * Color literals live in `src/styles.css` (@theme). Brand hex in CSS only;
 * use `bg-brand-*` / `text-brand-*`, not `BRAND_COLOR` or inline hex for UI chrome.
 */

import cn from "@/helpers/cn";

export const TEXT_PRIMARY_CLASS = "text-text-primary";

export const TEXT_MUTED_CLASS = "text-text-secondary";

/**
 * Any element that renders a figure which can change in place — counts, prices,
 * HP, percentages, timers. Tabular figures keep the layout from jittering when
 * a digit is swapped. Most call sites already carry `tabular-nums`; use this
 * name in new code so the intent is searchable.
 */
export const NUMERIC_CLASS = "tabular-nums";

export const BORDER_DEFAULT_CLASS = "border-border-default";

/** Stronger hairline on hover/focus — never a brand outline. */
export const BORDER_STRONG_CLASS = "border-border-strong";

export const FIELD_EMPHASIS_BORDER_CLASS =
  "hover:border-border-strong focus-within:border-border-strong focus-visible:border-border-strong";

export const DISABLED_SURFACE_CLASS = "bg-text-secondary/20";

export const ICON_MUTED_HOVER_CLASS =
  "text-text-secondary transition-colors duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary";

/** Pointer cursor only for mouse/trackpad; touch keeps the default arrow. */
export const INTERACTIVE_CURSOR_CLASS =
  "cursor-default [@media(hover:hover)_and_(pointer:fine)]:cursor-pointer";

export const OVERLAY_BACKDROP_CLASS =
  "bg-black/50 md:backdrop-blur-md dark:bg-black/70";

/**
 * Scrims — anything painted over imagery. Three levels of black and two of
 * white, so the same intent always produces the same veil instead of a
 * near-identical neighbour (`/55` next to `/50`).
 *
 *  - `SCRIM_FAINT`   — hint that media continues behind a floating chip
 *  - `SCRIM_MEDIA`   — standard dimming between media and chrome
 *  - `SCRIM_STRONG`  — opaque enough for a label on bright footage
 *  - `SCRIM_ON_MEDIA[_SUBTLE]` — control fills sitting on top of media
 */
export const SCRIM_FAINT_CLASS = "bg-black/25";

export const SCRIM_MEDIA_CLASS = "bg-black/50";

export const SCRIM_STRONG_CLASS = "bg-black/70";

export const SCRIM_ON_MEDIA_CLASS = "bg-white/20";

export const SCRIM_ON_MEDIA_SUBTLE_CLASS = "bg-white/10";

/**
 * The oversized decorative wordmark behind heroes and error pages ("Hey",
 * "404"). Two placements existed as copy-paste with drifting type sizes; this
 * is the single treatment. The decorative size is deliberately off the type
 * scale — it is illustration, not copy.
 */
export const WATERMARK_BASE_CLASS =
  "pointer-events-none absolute select-none font-extrabold leading-none tracking-tighter";

export const WATERMARK_ON_BRAND_CLASS = cn(
  WATERMARK_BASE_CLASS,
  "right-4 bottom-3 text-5xl text-white/[0.08] leading-none"
);

export const WATERMARK_ON_CANVAS_CLASS = cn(
  WATERMARK_BASE_CLASS,
  "inset-x-0 top-10 text-center text-[6.5rem] text-text-primary/[0.05] leading-[1.15] md:text-[8rem] dark:text-text-primary/[0.06]"
);

/**
 * Always-white plate under group / community logos (`surface-group-icon`).
 * Many glyphs are dark-on-transparent; `surface-raised` in dark hides them.
 * Never swap this back to `bg-surface-raised`.
 */
export const GROUP_ICON_SURFACE_CLASS =
  "bg-surface-group-icon dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)]";

/** Sidebar / panel section heading — one step above what it groups. */
export const PANEL_HEADING_CLASS =
  "font-semibold text-text-secondary text-xs uppercase tracking-wider";

/** Right-rail card titles share one size and case. */
export const SIDEBAR_CARD_TITLE_CLASS =
  "font-semibold text-sm text-text-primary leading-snug";

/**
 * One horizontal inset for every right-rail card, and the title + copy body
 * shared by the prose cards (stats, rewards, Google). The stack reads as a
 * single column only when each card starts on the same x; 14px on one card and
 * 16px on the next is what made the column look shaky.
 */
export const SIDEBAR_CARD_BODY_CLASS = "space-y-2 px-4 py-3";

/**
 * "See all" link beside a right-rail card title. The 16px text keeps the
 * header compact; the invisible ::before pad gives it the 44px touch target.
 */
export const SIDEBAR_CARD_HEADER_LINK_CLASS =
  "relative shrink-0 font-medium text-brand-text text-xs outline-none hover:underline focus-visible:underline before:absolute before:-inset-x-2 before:-inset-y-3.5 before:content-['']";

/** Footer link under a right-rail card. No trailing chevron. */
export const SIDEBAR_CARD_LINK_CLASS =
  "inline-flex min-h-11 items-center font-medium text-brand-text text-sm outline-none hover:underline focus-visible:underline";

/**
 * Recessed stat block inside a panel: label above a tabular value.
 * Pair with `SURFACE_WELL_CLASS`; this only owns the type.
 */
export const STAT_TILE_CLASS = "min-w-0";

export const STAT_TILE_VALUE_CLASS =
  "truncate font-semibold text-lg text-text-primary tabular-nums";

/**
 * One line, always. These tiles sit two-up in a ~280px sidebar, which leaves
 * each caption about 96px of inner width — "Görüntülenen gönderi" needs 112px.
 * Wrapping made the two tiles different heights (so the pair read as broken) in
 * every language whose caption is longer than the English one, so the label is
 * clamped to a single ellipsized line instead; `title` on the element carries
 * the full text for pointer and assistive users.
 */
export const STAT_TILE_LABEL_CLASS =
  "truncate text-text-secondary text-xs leading-snug";

export const settingsPageLayoutProps = {
  compactSpacing: true,
  hideMobileMenuTrigger: true,
  noIndex: true,
  zeroTopMargin: true
} as const;

export const SETTINGS_CARD_HEADER_TITLE_CLASS =
  "font-semibold text-lg text-text-primary leading-tight tracking-tight";

export const groupSettingsPageLayoutProps = {
  noIndex: true,
  zeroTopMargin: true
} as const;

export const feedPageLayoutProps = {
  compactSpacing: true,
  hideMobileMenuTrigger: true,
  zeroTopMargin: true
} as const;
