import {
  forwardRef,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useImperativeHandle,
  useRef
} from "react";
import { playNavIconMotion } from "@/components/Shared/Navbar/navIconMotions";

export interface AnimatedIconHandle {
  play: () => void;
}

interface AnimatedIconProps {
  children: ReactNode;
  name: string;
}

const REPLAY_GAP_MS = 300;

const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Motion is a ~40 KB gzip package, so it must not sit on the shell graph. The
 * icon recipes are plain Web Animations keyframes (`playNavIconMotion`), which
 * only run on interaction anyway.
 */
const AnimatedIcon = forwardRef<AnimatedIconHandle, AnimatedIconProps>(
  ({ children, name }, ref) => {
    const scope = useRef<HTMLSpanElement>(null);
    const lastPlayedAt = useRef(0);

    useImperativeHandle(ref, () => ({
      play() {
        if (prefersReducedMotion()) {
          return;
        }

        const now = performance.now();

        if (now - lastPlayedAt.current < REPLAY_GAP_MS) {
          return;
        }

        lastPlayedAt.current = now;
        const node = scope.current;

        if (node) {
          playNavIconMotion(node, name);
        }
      }
    }));

    return (
      <span className="inline-grid place-items-center" ref={scope}>
        {children}
      </span>
    );
  }
);

AnimatedIcon.displayName = "AnimatedIcon";

export const useNavIconPlayback = (
  isActive: boolean
): {
  iconRef: RefObject<AnimatedIconHandle | null>;
  playFromPointer: (event: PointerEvent<HTMLElement>) => void;
  playFromFocus: () => void;
} => {
  const iconRef = useRef<AnimatedIconHandle>(null);
  const wasActive = useRef(isActive);

  useEffect(() => {
    if (isActive && !wasActive.current) {
      iconRef.current?.play();
    }

    wasActive.current = isActive;
  }, [isActive]);

  const playWhenIdle = () => {
    if (isActive) {
      return;
    }

    iconRef.current?.play();
  };

  return {
    iconRef,
    playFromFocus: playWhenIdle,
    playFromPointer: (event) => {
      if (event.pointerType !== "mouse") {
        return;
      }

      playWhenIdle();
    }
  };
};

export default AnimatedIcon;
