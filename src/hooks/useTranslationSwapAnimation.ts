import { useEffect, useRef } from "react";

const SWAP_CLASS = "motion-translation-swap";
const FALLBACK_CLEAR_MS = 220;

/**
 * Replays a subtle CSS opacity/rise swap only when the rendered translation
 * state (`original` <-> `translated`) changes for the *same* entity.
 *
 * Never animates on initial mount (including cache hits) or when a virtualized
 * card is recycled for a different post/account, and never unmounts `<Markup>`.
 */
export const useTranslationSwapAnimation = <T extends HTMLElement>(
  entityKey: string,
  variantKey: string
) => {
  const ref = useRef<T | null>(null);
  const lastRef = useRef({ entityKey, variantKey });

  useEffect(() => {
    const previous = lastRef.current;
    lastRef.current = { entityKey, variantKey };

    if (
      previous.entityKey !== entityKey ||
      previous.variantKey === variantKey
    ) {
      return;
    }

    const element = ref.current;

    if (!element) {
      return;
    }

    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    element.classList.remove(SWAP_CLASS);

    let clearTimer = 0;
    const handleAnimationEnd = () => {
      element.classList.remove(SWAP_CLASS);

      if (clearTimer) {
        window.clearTimeout(clearTimer);
        clearTimer = 0;
      }
    };

    const frameId = window.requestAnimationFrame(() => {
      element.classList.add(SWAP_CLASS);
      element.addEventListener("animationend", handleAnimationEnd, {
        once: true
      });
      clearTimer = window.setTimeout(handleAnimationEnd, FALLBACK_CLEAR_MS);
    });

    return () => {
      window.cancelAnimationFrame(frameId);
      element.removeEventListener("animationend", handleAnimationEnd);

      if (clearTimer) {
        window.clearTimeout(clearTimer);
      }

      element.classList.remove(SWAP_CLASS);
    };
  }, [entityKey, variantKey]);

  return ref;
};
