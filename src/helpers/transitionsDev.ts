import { cssDurationMs, motionMs } from "@/helpers/motion";

/**
 * Overlay transition classes.
 *
 * These are Tailwind duration utilities (`duration-200`), not arbitrary values:
 * the motion ladder is 75 / 150 / 200 / 300, and those four already exist in
 * Tailwind's scale. An arbitrary `duration-[250ms]` used to let a call site
 * invent a fifth step, which is how the modal and the sheet drifted apart.
 *
 * Reduced motion is handled globally in `src/styles.css`
 * (`transition-duration: 0.01ms !important`), so no `motion-reduce:` utilities
 * are needed here. Keep that global value above zero: at exactly 0 the
 * `transitionend` event never fires and overlays never unmount.
 */

/** Modal, alert, dialog: 200ms in, 150ms out. */
export const T_MODAL_ENTER = "duration-200";
export const T_MODAL_LEAVE = "duration-150";

/** Sheet, drawer, bottom panel: 300ms both ways. */
export const T_PANEL_ENTER = "duration-300";
export const T_PANEL_LEAVE = "duration-300";

/** Floating menu: 200ms in, 150ms out. */
export const T_DROPDOWN_ENTER = "duration-200";
export const T_DROPDOWN_LEAVE = "duration-150";

/**
 * A CSS duration in milliseconds. Kept for existing callers; delegates to the
 * shared motion cache so there is one parser and one read per property.
 */
export const readCssDurationMs = (property: string, fallback: number): number =>
  cssDurationMs(property, fallback);

/** Re-exported so timer code can read the same ladder as the classes above. */
export const motionDurationMs = motionMs;
