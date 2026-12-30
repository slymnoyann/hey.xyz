import cn from "@/helpers/cn";

/**
 * Interaction standard — see docs/design.md.
 *
 * A brand keyboard outline applies only to buttons and links, from `@layer
 * base` in `src/styles.css`. `:where()` keeps that rule at zero specificity,
 * so `outline-*` on a component always wins. Text fields are not in that
 * rule: the halo sits on the rounded box (`FIELD_FOCUS_WITHIN_RING_CLASS`),
 * and the composer leaves the caret as the only focus cue.
 *
 * Reduced motion is handled globally too, so transition constants stay lean.
 */

/** Keyboard cue for compact controls — surface fill, never a brand ring. */
export const FOCUS_RING_CLASS = cn(
  "outline-none focus-visible:bg-surface-hover"
);

/** Controls layered over dark media (lightbox, Reels chrome). */
export const FOCUS_RING_ON_MEDIA_CLASS = cn(
  "outline-none focus-visible:bg-white/20"
);

/**
 * iOS Safari zooms the visual viewport when a focused field is under 16px.
 * Our type scale uses 15px (`text-base`) and 13.1px (`text-sm`), so this
 * class must win over those utilities on the control itself.
 */
export const FORM_CONTROL_FONT_CLASS = "text-[16px]";

/** Form fields trade the outline for a 1px brand edge on the control itself. */
export const FIELD_FOCUS_RING_CLASS = cn(
  "focus-visible:outline-none! focus-visible:ring-1 focus-visible:ring-brand-500/40"
);

/** Wrapper elements that own the halo on behalf of a nested field. */
export const FIELD_FOCUS_WITHIN_RING_CLASS = cn(
  "focus-within:ring-1 focus-within:ring-brand-500/40"
);

/**
 * For a wrapper with buttons of its own beside the field: the halo says where
 * typing goes, so a focused button in there does not light it.
 */
export const FIELD_INPUT_FOCUS_RING_CLASS = cn(
  "has-[input:focus]:ring-1 has-[input:focus]:ring-brand-500/40"
);

/** Floating listbox/menu focus edge — same brand halo as form fields. */
export const DROPDOWN_FOCUS_RING_CLASS = FIELD_FOCUS_RING_CLASS;

/** Nested search field inside a floating list — same brand halo. */
export const DROPDOWN_FOCUS_WITHIN_RING_CLASS = FIELD_FOCUS_WITHIN_RING_CLASS;

export const DISABLED_CONTROL_CLASS = cn(
  "disabled:cursor-not-allowed disabled:opacity-50"
);

/**
 * Grows a small inline control's hit area to ~44px without touching layout.
 * An author name is 39×21 and a timestamp 29×20 — both under the 44px floor —
 * but they sit in dense metadata rows where padding would break the rhythm.
 * The pseudo-element is invisible and inherits the parent's stacking, so the
 * neighbouring links stay tappable.
 */
export const TOUCH_TARGET_EXPAND_CLASS =
  "relative after:absolute after:-inset-2.5 after:content-['']";

/** Same idea, one step larger, for standalone text links ("Show more"). */
export const TOUCH_TARGET_EXPAND_WIDE_CLASS =
  "relative after:absolute after:-inset-x-2 after:-inset-y-3.5 after:content-['']";
