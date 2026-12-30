import { type RefObject, useEffect, useRef } from "react";

/** Clicks the real menu button once after it replaced the plain one. */
export const useAutoOpenMenu = (
  buttonRef: RefObject<HTMLButtonElement | null>,
  autoOpen: boolean
) => {
  const hasOpenedRef = useRef(false);

  useEffect(() => {
    if (!autoOpen || hasOpenedRef.current) {
      return;
    }

    hasOpenedRef.current = true;
    buttonRef.current?.focus({ preventScroll: true });
    buttonRef.current?.click();
  }, [autoOpen, buttonRef]);
};
