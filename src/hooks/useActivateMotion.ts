import { type RefObject, useEffect, useRef } from "react";
import { type IconMotion, playIconMotion } from "@/helpers/iconMotion";

/** Plays a motion on the element each time `isActive` turns on. */
export const useActivateMotion = <T extends Element>(
  isActive: boolean,
  motion: IconMotion,
  isEnabled = true
): RefObject<T | null> => {
  const elementRef = useRef<T>(null);
  const wasActiveRef = useRef(isActive);

  useEffect(() => {
    const wasActive = wasActiveRef.current;
    wasActiveRef.current = isActive;

    if (!isEnabled || !isActive || wasActive) {
      return;
    }

    const animation = playIconMotion(elementRef.current, motion);

    return () => animation?.cancel();
  }, [isActive, isEnabled, motion]);

  return elementRef;
};
