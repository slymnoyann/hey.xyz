import { useCallback, useRef } from "react";

const TOAST_GUEST_LIFT_PROPERTY = "--hey-toast-guest-lift";

/**
 * Callback ref for bottom chrome that toasts must clear (the guest sign-up
 * bar). Publishes the element's live height as `--hey-toast-guest-lift` on
 * <html>; `--hey-toast-offset-bottom` in styles.css adds it. A bar hidden by
 * CSS measures 0, and unmounting clears the property.
 */
const useToastBottomLift = () => {
  const observerRef = useRef<ResizeObserver | null>(null);

  return useCallback((node: HTMLElement | null) => {
    observerRef.current?.disconnect();
    observerRef.current = null;

    const root = document.documentElement;

    if (!node) {
      root.style.removeProperty(TOAST_GUEST_LIFT_PROPERTY);
      return;
    }

    let lastHeight: number | null = null;
    const publish = (height: number): void => {
      const rounded = Math.round(height);

      // A custom property on <html> restyles the whole document; skip no-ops.
      if (rounded === lastHeight) {
        return;
      }

      lastHeight = rounded;
      root.style.setProperty(TOAST_GUEST_LIFT_PROPERTY, `${rounded}px`);
    };

    if (typeof ResizeObserver === "undefined") {
      requestAnimationFrame(() => publish(node.offsetHeight));
      return;
    }

    // The observer's first callback arrives right after layout with the size
    // already measured. Reading offsetHeight here instead forced a synchronous
    // layout of the whole page in the middle of the first render.
    const observer = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      const borderBox = entry?.borderBoxSize?.[0];

      publish(borderBox ? borderBox.blockSize : node.offsetHeight);
    });
    observer.observe(node);
    observerRef.current = observer;
  }, []);
};

export default useToastBottomLift;
