import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";

/**
 * Unified toolbar button geometry across insert, options, and format controls:
 * - Mobile: 40x44px hit slot (44px HIG height, zero negative-inset overlap)
 * - Desktop (`sm+`): 40x40px crisp circle so all 9 controls sit without overflow
 * - Inherits Hey's standard 1.5px stroke language instead of fragile 1.25px
 */
export const composerToolbarActionClassName = cn(
  "relative inline-flex h-11 w-9 shrink-0 touch-manipulation items-center justify-center rounded-full text-text-secondary outline-none sm:size-10",
  "transition-colors duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary",
  "disabled:pointer-events-none disabled:opacity-50",
  "[&_img]:block [&_svg]:block [&_svg_*]:[vector-effect:non-scaling-stroke]",
  FOCUS_RING_CLASS
);

/** Active/open state pill: stays tinted on hover so active state never washes out. */
export const composerToolbarActionActiveClassName =
  "bg-surface-selected text-brand-text hover:bg-surface-selected hover:text-brand-text";

/** Format controls share the exact geometry and hover/active rhythm of insert controls. */
export const composerToolbarFormatActionClassName =
  composerToolbarActionClassName;

/** Compact badge for active counts (attached media count, active post options count). */
export const composerToolbarBadgeClassName =
  "pointer-events-none absolute top-1 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-600 px-1 font-semibold text-white text-xs tabular-nums leading-none ring-2 ring-surface-raised";

/** Hairline between clusters; shorter than the bar edge so it recedes. */
export const composerToolbarDividerClassName = cn(
  "mx-0.5 h-5 w-px shrink-0 self-center bg-border-default sm:mx-1.5"
);

export const composerToolbarRowClassName = cn(
  // Starts at the composer's left edge: the negative margin cancels the first
  // button's hit-slot padding so its glyph lines up with the avatar.
  "-ml-2 flex min-w-0 flex-1 basis-0 flex-nowrap items-center gap-0 overflow-x-auto overflow-y-hidden pl-0 sm:gap-0.5",
  "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
);

/** Trailing controls; clean mask only when adjacent content scrolls under. */
export const composerToolbarSubmitClassName = cn(
  "relative z-local ml-auto flex shrink-0 items-center gap-2 bg-surface-raised pl-2 sm:gap-2.5 sm:pl-3",
  "before:pointer-events-none before:absolute before:inset-y-0 before:right-full before:w-5",
  "before:bg-surface-raised before:[mask-image:linear-gradient(to_left,black,transparent)] before:content-['']"
);

/** Bar chrome: one definite top edge plus a veil so scrolled text fades under it. */
export const composerToolbarShellClassName = cn(
  "relative flex w-full min-w-0 shrink-0 touch-manipulation flex-col",
  "border-border-default border-t bg-surface-raised px-3 pt-2 pb-[max(0.875rem,env(safe-area-inset-bottom,0px))] sm:px-5 sm:pb-4",
  "before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-3",
  "before:bg-gradient-to-t before:from-surface-raised before:to-transparent before:content-['']"
);
