/**
 * Motion scale — the JS face of the tokens in `src/styles.css` `@theme`.
 *
 * One easing, four durations, named recipes. Call sites pass a recipe name or
 * a step name, never a raw millisecond value: an overlay that closes in 150ms
 * and a sheet that closes in 350ms were two independent opinions about how
 * long a dismissal takes.
 *
 * The values are read from CSS once, lazily, and memoized. Reading
 * `getComputedStyle` per render would put a style flush in the middle of an
 * animation, which is exactly when it is most expensive.
 */

export type MotionDuration = "instant" | "quick" | "base" | "slow";

/** Fallbacks mirror `@theme`; used before CSS loads and during prerender. */
const MOTION_DURATION_FALLBACK: Record<MotionDuration, number> = {
  base: 200,
  instant: 75,
  quick: 150,
  slow: 300
};

export const MOTION_DURATION = MOTION_DURATION_FALLBACK;

/** Recipe names as CSS classes — see `src/motion.css` for the definitions. */
export const MOTION_RECIPE_CLASS = {
  dropdown: "motion-dropdown",
  fadeIn: "motion-fade-in",
  field: "motion-field",
  overlay: "motion-overlay",
  press: "motion-press",
  routeEnter: "motion-route-enter",
  sheet: "motion-sheet"
} as const;

export type MotionRecipe = keyof typeof MOTION_RECIPE_CLASS;

/**
 * A CSS time in milliseconds. The build writes `300ms` as `.3s`; read as a bare
 * number that was 0.3 ms, and every movement timed from here was over in one
 * frame on the live site, although it ran in development.
 */
export const parseCssDurationMs = (raw: string): number | null => {
  const match = /^\s*(\d*\.?\d+)(m?s)\s*$/i.exec(raw);

  if (!match) {
    return null;
  }

  return Number(match[1]) * (match[2].toLowerCase() === "s" ? 1000 : 1);
};

const resolvedDurationMs: Partial<Record<MotionDuration, number>> = {};

/**
 * Resolved motion step in milliseconds. Reads the CSS custom property once per
 * step; if the document is unavailable (SSR / prerender) it returns the
 * fallback so timers still run.
 */
export const motionMs = (duration: MotionDuration): number => {
  const cached = resolvedDurationMs[duration];

  if (cached !== undefined) {
    return cached;
  }

  if (typeof window === "undefined" || typeof document === "undefined") {
    return MOTION_DURATION_FALLBACK[duration];
  }

  const raw = window
    .getComputedStyle(document.documentElement)
    .getPropertyValue(`--motion-duration-${duration}`);
  const value = parseCssDurationMs(raw) ?? MOTION_DURATION_FALLBACK[duration];

  resolvedDurationMs[duration] = value;

  return value;
};

/**
 * Milliseconds to wait for a CSS transition on the same element. The CSS
 * animation and the JS timer must not be two separate numbers: a timer that
 * fires early leaves a half-transparent panel, one that fires late makes a
 * dismissal feel stuck.
 */
export const motionWaitMs = (duration: MotionDuration, marginMs = 50): number =>
  motionMs(duration) + marginMs;

/** Class list for a recipe, for call sites that compose with `cn`. */
export const motionRecipeClass = (recipe: MotionRecipe): string =>
  MOTION_RECIPE_CLASS[recipe];

const resolvedCustomMs = new Map<string, number>();

/**
 * Any `--*-dur: <n>ms` custom property, memoized. Used by the vendored
 * `transitions-dev.css` snippets (shake, text swap), whose physical timings are
 * not on the motion ladder but still must not be read twice per animation.
 */
export const cssDurationMs = (property: string, fallback: number): number => {
  const cached = resolvedCustomMs.get(property);

  if (cached !== undefined) {
    return cached;
  }

  if (typeof window === "undefined" || typeof document === "undefined") {
    return fallback;
  }

  const raw = window
    .getComputedStyle(document.documentElement)
    .getPropertyValue(property);
  const value = parseCssDurationMs(raw) ?? fallback;

  resolvedCustomMs.set(property, value);

  return value;
};
