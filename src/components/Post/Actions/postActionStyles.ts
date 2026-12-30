import cn from "@/helpers/cn";
import {
  FOCUS_RING_CLASS,
  FOCUS_RING_ON_MEDIA_CLASS
} from "@/helpers/interactionStyles";

export type PostActionChrome = "default" | "feed" | "reels";

export const isPostActionChipChrome = (
  chrome: PostActionChrome
): chrome is "feed" | "reels" => chrome === "feed" || chrome === "reels";

/**
 * Glyph + count share one optical size per viewport (HIG: size SF-style
 * symbols to the adjacent caption/footnote, not a larger toolbar glyph).
 * 18px icon, 14.3px count; 44px tap row on phones and 36px from `md`.
 */
const postActionRowClassName =
  "group inline-flex h-9 min-h-9 max-w-full min-w-0 items-center gap-1 overflow-visible transition-colors duration-150 ease-standard lg:h-8 lg:min-h-8";

export const postActionButtonSlotClassName =
  "inline-flex h-9 w-8 shrink-0 items-center justify-center lg:h-8";

/**
 * One slot geometry for every action surface — the feed row and the reels
 * pill bar. The glyph pins left and the numeral pins right, so the two never
 * touch and an absent numeral cannot slide the glyph. Display stays with the
 * surface: a block-level `flex` for the full-width feed button, `inline-flex`
 * for a reels chip that sizes to its content.
 */
export const postActionSlotLayoutClassName =
  "min-w-0 items-center justify-between gap-1";

/**
 * 1.5px hairline that survives downscaling the 24-unit Heroicons viewBox to
 * 20px. `vectorEffect` handed to a Heroicon lands on the <svg> root and is not
 * inherited, so the non-scaling stroke is declared on the path itself through
 * a descendant selector (styles.css already does this for `button svg *`; the
 * utility covers non-button surfaces such as the views readout).
 */
export const postActionGlyphStrokeClassName =
  "[&_svg]:stroke-[1.5] [&_svg_*]:[vector-effect:non-scaling-stroke]";

/**
 * Icon + count share one compact cluster. Named group keeps hover disc on this
 * control, not the whole action row.
 *
 * 4px between glyph and numeral: the count used to sit flush against the next
 * action's icon, which read as one run-on block at 360px. `justify-between`
 * keeps the glyph on the left even when the numeral slot is empty.
 */
export const postActionClusterClassName = cn(
  "group/action relative inline-flex max-w-full touch-manipulation",
  postActionSlotLayoutClassName,
  "overflow-visible outline-none active:scale-[0.92] motion-reduce:active:scale-100"
);

/** The frame matches the glyph on every width. */
export const postActionGlyphFrameClassName = cn(
  "post-action-disc relative inline-flex size-icon-action shrink-0 items-center justify-center",
  postActionGlyphStrokeClassName
);

const POST_ACTION_DISC_CLASS = {
  bookmark: "post-action-disc-bookmark",
  comment: "post-action-disc-comment",
  like: "post-action-disc-like",
  neutral: "post-action-disc-neutral",
  quiet: "",
  repost: "post-action-disc-repost",
  share: "post-action-disc-share"
} as const;

/**
 * Icon-only trailing action (share). Leading actions with a count
 * use the cluster + glyph frame instead of this 32px slot.
 */
export const postActionButtonClassName = cn(
  "relative isolate rounded-full outline-none",
  postActionButtonSlotClassName,
  "active:scale-95 motion-reduce:active:scale-100"
);

export type PostActionAccent =
  | "bookmark"
  | "comment"
  | "like"
  | "neutral"
  | "quiet"
  | "repost"
  | "share";

/** Disc tint on hover — on the glyph only, at 10% so the action reads before the click. */
const ACCENT_DISC_CLASS: Record<PostActionAccent, string> = {
  bookmark: "md:group-hover/action:before:bg-action-bookmark/10",
  comment: "md:group-hover/action:before:bg-action-comment/10",
  like: "md:group-hover/action:before:bg-action-like/10",
  neutral: "md:group-hover/action:before:bg-surface-hover",
  quiet: "",
  repost: "md:group-hover/action:before:bg-action-repost/10",
  share: "md:group-hover/action:before:bg-action-share/10"
};

/** Colour once the action is on — the glyph and its count share it. */
const ACCENT_ACTIVE_TEXT_CLASS: Record<PostActionAccent, string> = {
  bookmark: "text-action-bookmark",
  comment: "text-action-comment",
  like: "text-action-like",
  neutral: "text-text-primary",
  quiet: "text-text-secondary",
  repost: "text-action-repost",
  share: "text-action-share"
};

/**
 * The numeral inherits the wrapper tone. The wrapper already resolves an
 * AA-safe hue per surface (`brand-text` in the feed, `*-on-media` on reels),
 * so a second colour here only reintroduced the 3.58:1 brand-500 count on the
 * white post surface, or put a dark-theme token on a reels chip.
 */
export const postActionActiveCountClassName = "text-inherit";

/** Resting colour, previewing the accent on hover so the outcome is legible. */
const ACCENT_IDLE_TEXT_CLASS: Record<PostActionAccent, string> = {
  bookmark:
    "text-text-secondary transition-colors duration-150 ease-standard hover:text-action-bookmark dark:text-text-secondary",
  comment:
    "text-text-secondary transition-colors duration-150 ease-standard hover:text-action-comment dark:text-text-secondary",
  like: "text-text-secondary transition-colors duration-150 ease-standard hover:text-action-like dark:text-text-secondary",
  neutral:
    "text-text-secondary transition-colors duration-150 ease-standard hover:text-text-primary dark:text-text-secondary",
  quiet: "text-text-secondary",
  repost:
    "text-text-secondary transition-colors duration-150 ease-standard hover:text-action-repost dark:text-text-secondary",
  share:
    "text-text-secondary transition-colors duration-150 ease-standard hover:text-action-share dark:text-text-secondary"
};

/**
 * Tone for the wrapper. Both the glyph and the count inherit from here, so an
 * action never shows a coloured icon next to a grey number.
 */
export const getPostActionToneClassName = (
  accent: PostActionAccent,
  isActive: boolean | undefined
): string =>
  isActive ? ACCENT_ACTIVE_TEXT_CLASS[accent] : ACCENT_IDLE_TEXT_CLASS[accent];

/**
 * Reels chips sit on a 70% black plate over arbitrary video. Idle text is
 * white; an active action keeps its hue but uses the on-media tone, which
 * clears 4.5:1 even when the frame behind the plate is pure white.
 */
const ACCENT_ON_MEDIA_TEXT_CLASS: Record<PostActionAccent, string> = {
  bookmark: "text-warning-on-media",
  comment: "text-comment-on-media",
  like: "text-brand-on-media",
  neutral: "text-white",
  quiet: "text-white",
  repost: "text-success-on-media",
  share: "text-white"
};

export const getPostActionChromeToneClassName = (
  chrome: PostActionChrome,
  accent: PostActionAccent,
  isActive: boolean | undefined
): string =>
  chrome === "reels"
    ? isActive
      ? ACCENT_ON_MEDIA_TEXT_CLASS[accent]
      : "text-white"
    : getPostActionToneClassName(accent, isActive);

export const getPostActionDiscClassName = (accent: PostActionAccent): string =>
  ACCENT_DISC_CLASS[accent];

/** One glyph size at every width: 18px draws the same ink as X's 18.75px
 * glyphs, because our 1.5px stroke runs outside the path. */
export const postActionIconClassName = "size-icon-action shrink-0";

export const postActionDetailIconClassName =
  "size-icon-lg shrink-0 md:size-icon-xl";

/**
 * Reels keeps its own glyph: the chip sits on arbitrary video, where legibility
 * beats matching the feed's type ratio, so the mark stays a step larger than the
 * feed's 18px. It is chrome-scoped rather than global because a feed card and a
 * reels overlay never share a row.
 */
const postActionReelsIconClassName = "size-icon-lg shrink-0 md:size-icon-md";

export const resolvePostActionIconClassName = (
  chrome: PostActionChrome,
  showCount: boolean | undefined
): string => {
  if (chrome === "reels") {
    return postActionReelsIconClassName;
  }

  return showCount ? postActionDetailIconClassName : postActionIconClassName;
};

/**
 * Reels overlay: every control paints its own chip so the glyph stays legible
 * over arbitrary video. One chip geometry for all of them — 36px tall, one
 * corner, one hairline — and a counted action grows into a pill by exactly the
 * width of its numeral. The numeral seat itself is the shared slot layout from
 * the feed row, not a second geometry: glyph left, count right, same 2ch
 * gutter, so both surfaces behave identically.
 * The hairline is inset: an outward ring on each of six chips reads as six
 * bubbles and intersects when two chips sit close.
 */
const postActionReelsChipClassName = cn(
  "inline-flex h-11 min-h-11 items-center justify-center gap-1.5 rounded-full bg-black/70 backdrop-blur-md shadow-[inset_0_0_0_1px_rgba(255,255,255,0.18)] md:h-9 md:min-h-9",
  "transition-colors duration-150 ease-standard hover:bg-black/85 active:scale-95 motion-reduce:active:scale-100",
  FOCUS_RING_ON_MEDIA_CLASS
);

const postActionReelsPillClassName = cn(
  postActionReelsChipClassName,
  postActionSlotLayoutClassName,
  "min-w-11 px-3 md:min-w-9 md:px-2.5"
);

const postActionReelsCircleClassName = cn(
  postActionReelsChipClassName,
  "w-11 shrink-0 px-0 md:w-9"
);

/** Matches the glyph box cleanly on both mobile (20px) and desktop (18px). */
const postActionReelsGlyphFrameClassName = cn(
  "inline-flex size-5 shrink-0 items-center justify-center",
  postActionGlyphStrokeClassName
);

const postActionReelsRowClassName =
  "inline-flex h-11 min-h-11 max-w-full min-w-0 items-center overflow-visible md:h-9 md:min-h-9";

/**
 * 10px inset on wider rows (`@[19rem]+`), tightened to 6px on compact phone
 * rows so Comment/Repost/Like/Views + Bookmark/Share all fit without crowding.
 * Cancelled by the row's negative horizontal margin so the first glyph stays
 * aligned with the text column.
 */
const postActionFeedPillClassName = cn(
  "group/action relative flex h-full w-full px-1.5 @[19rem]:px-2.5",
  postActionSlotLayoutClassName,
  "justify-start gap-0.5 @[19rem]:gap-1",
  FOCUS_RING_CLASS
);

const postActionSpreadHitClassName =
  "after:absolute after:-inset-y-1 after:inset-x-0 after:content-['']";

const postActionFeedCircleClassName = cn(
  "group/action relative grid size-full place-items-center rounded-full after:absolute after:-inset-x-1 after:inset-y-0 after:content-['']",
  postActionGlyphStrokeClassName,
  FOCUS_RING_CLASS
);

const postActionFeedChipRowClassName =
  "flex h-full w-full min-w-0 items-center";

/**
 * Four equal slots plus a fixed trailing pair, the same spread at every width.
 * The margins take back the first slot's padding and the last slot's air, so
 * the row starts and ends where the text and the pictures above it do.
 */
export const postActionsFeedChipLayoutClassName =
  "-mr-2 -ml-1.5 flex w-[calc(100%+14px)] min-w-0 items-center justify-between @[19rem]:-mr-3 @[19rem]:-ml-2.5 @[19rem]:w-[calc(100%+22px)]";

export const postActionsFeedChipLeadingGroupClassName = "contents";

export const postActionsReactionGroupClassName = "contents";

/** 44px tap height on phones, 36px from `md`; the width is an equal share. */
export const postActionsFeedChipItemClassName =
  "relative flex h-11 min-h-11 min-w-0 flex-1 touch-manipulation items-center md:h-9 md:min-h-9";

/** Bookmark and share: two 36px columns with no gap between them. */
export const postActionsFeedChipTrailingGroupClassName =
  "flex h-11 min-h-11 shrink-0 items-center md:h-9 md:min-h-9";

export const postActionsFeedChipTrailingItemClassName =
  "relative flex h-11 w-8 shrink-0 items-center justify-center @[19rem]:w-9 md:h-9";

/**
 * Always visible across phone widths (including 360px devices like Samsung
 * Galaxy A34); compact container padding below `@[19rem]` keeps Comment,
 * Repost, Like, Views, Bookmark, and Share cleanly spaced without hiding views.
 */
export const FEED_VIEWS_ITEM_CLASS = "flex";

export const postActionsDetailLayoutClassName =
  "grid w-full min-w-0 grid-cols-4 items-center overflow-visible";

export const postActionsDetailItemClassName =
  "relative flex min-w-0 items-center justify-center overflow-visible";

export const getPostActionChipPillClassName = (
  chrome: PostActionChrome,
  hasCount = true
): string => {
  if (chrome === "reels") {
    return hasCount
      ? postActionReelsPillClassName
      : postActionReelsCircleClassName;
  }

  if (chrome === "feed") {
    return cn(
      postActionFeedPillClassName,
      postActionSpreadHitClassName,
      "max-md:rounded-full"
    );
  }

  return postActionClusterClassName;
};

export const getPostActionChipCircleClassName = (
  chrome: PostActionChrome,
  accent: PostActionAccent = "neutral"
): string => {
  if (chrome === "reels") {
    return postActionReelsCircleClassName;
  }

  if (chrome === "feed") {
    return cn(
      "post-action-disc",
      POST_ACTION_DISC_CLASS[accent],
      postActionFeedCircleClassName
    );
  }

  return cn(getPostActionDiscClassName(accent), postActionButtonClassName);
};

export const getPostActionChipGlyphFrameClassName = (
  chrome: PostActionChrome,
  accent: PostActionAccent,
  bare = false
): string =>
  chrome === "reels"
    ? postActionReelsGlyphFrameClassName
    : cn(
        bare ? null : POST_ACTION_DISC_CLASS[accent],
        postActionGlyphFrameClassName
      );

export const getPostActionChipControlRowClassName = (
  chrome: PostActionChrome
): string => {
  if (chrome === "reels") {
    return postActionReelsRowClassName;
  }

  if (chrome === "feed") {
    return postActionFeedChipRowClassName;
  }

  return postActionRowClassName;
};

export const postActionsReelsShellClassName =
  "mt-0 flex min-h-11 w-full min-w-0 shrink-0 items-center overflow-visible md:min-h-9";

/**
 * Even rhythm across the whole row. The two groups are `contents`, so the seven
 * chips become siblings of this flex row and `justify-between` distributes them
 * with equal gaps — instead of a 5-column grid that left every chip hugging the
 * left edge of its cell, and a trailing pair that overlapped by 4px.
 */
export const postActionsReelsLayoutClassName =
  "flex w-full min-w-0 items-center justify-between gap-x-1 overflow-visible";

export const postActionsReelsLeadingGroupClassName = "contents";

export const postActionsReelsItemClassName =
  "relative flex min-w-0 items-center justify-center overflow-visible";

export const postActionsReelsTrailingGroupClassName = "contents";

export const postActionsReelsTrailingItemClassName =
  "relative flex shrink-0 items-center justify-center overflow-visible";

/**
 * Sofia digits are 66% of the font size tall, X's Chirp digits 73%: 14.3px here
 * draws the same 9.5px digit as X's 13px. The count sits on a line box of its own height, so `items-center` puts it on the
 * glyph's centre line; the 1px drop makes up for the digits sitting high in their
 * box. The 2ch seat keeps a slot still when a count goes 9 → 10.
 */
export const postActionCountGutterClassName =
  "inline-flex min-w-[1.5ch] @[19rem]:min-w-[2ch] flex-none items-center justify-start translate-y-px text-left text-(length:--post-action-count) leading-none tabular-nums";

export const postActionsItemClassName =
  "relative flex min-w-0 items-center justify-start overflow-visible";
