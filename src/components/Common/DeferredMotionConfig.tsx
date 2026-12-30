import { memo, type ReactNode, useEffect } from "react";
import { scheduleIdle } from "@/helpers/scheduleIdle";

interface DeferredMotionConfigProps {
  children: ReactNode;
}

/**
 * Applies reduced-motion globally without wrapping children in MotionConfig.
 * Wrapping after a lazy import remounts the whole tree (FOUC / state reset).
 */
const DeferredMotionConfig = ({ children }: DeferredMotionConfigProps) => {
  useEffect(() => {
    return scheduleIdle(
      () => {
        void import("motion/react").then(({ MotionGlobalConfig }) => {
          const prefersReducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
          ).matches;

          if (prefersReducedMotion) {
            MotionGlobalConfig.skipAnimations = true;
          }
        });
      },
      { delayMs: 8000, timeoutMs: 2000 }
    );
  }, []);

  return children;
};

export default memo(DeferredMotionConfig);
