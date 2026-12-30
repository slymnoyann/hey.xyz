/**
 * One-shot icon motions on the Web Animations API: native, so no route pays
 * for a motion library.
 */
export type IconMotion = "bloom" | "drop" | "lift" | "nod" | "pop" | "spin";

/** `--ease-standard` from styles.css. */
const EASING = "cubic-bezier(0.22, 1, 0.36, 1)";
/** The nav bar's pop is slower than a post action. */
const POP_MS = 550;
const ACTION_MS = 300;

const KEYFRAMES: Record<IconMotion, Keyframe[]> = {
  bloom: [
    { transform: "scale(0.6) rotate(-40deg)" },
    { transform: "scale(1.2) rotate(8deg)" },
    { transform: "scale(1) rotate(0deg)" }
  ],
  drop: [
    { transform: "translateY(0) scale(1)" },
    { transform: "translateY(-5px) scale(1)" },
    { transform: "translateY(1px) scale(1.1, 0.9)" },
    { transform: "translateY(0) scale(1)" }
  ],
  lift: [
    { transform: "translateY(0)" },
    { transform: "translateY(-5px)" },
    { transform: "translateY(0)" }
  ],
  nod: [
    { transform: "rotate(0deg) scale(1)" },
    { transform: "rotate(-12deg) scale(1.1)" },
    { transform: "rotate(6deg) scale(1.05)" },
    { transform: "rotate(0deg) scale(1)" }
  ],
  pop: [
    { transform: "scale(1)" },
    { transform: "scale(0.88)" },
    { transform: "scale(1.22)" },
    { transform: "scale(1)" }
  ],
  spin: [{ transform: "rotate(-180deg)" }, { transform: "rotate(0deg)" }]
};

export const playIconMotion = (
  element: Element | null | undefined,
  motion: IconMotion
): Animation | null => {
  if (
    !element ||
    typeof element.animate !== "function" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return null;
  }

  return element.animate(KEYFRAMES[motion], {
    duration: motion === "pop" ? POP_MS : ACTION_MS,
    easing: EASING
  });
};
