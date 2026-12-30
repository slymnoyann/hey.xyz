import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";

interface VisualViewportFrame {
  bottomInset: number;
  height: number;
  offsetLeft: number;
  offsetTop: number;
  width: number;
}

const EMPTY_FRAME: VisualViewportFrame = {
  bottomInset: 0,
  height: 0,
  offsetLeft: 0,
  offsetTop: 0,
  width: 0
};

const framesEqual = (a: VisualViewportFrame, b: VisualViewportFrame): boolean =>
  a.height === b.height &&
  a.width === b.width &&
  a.offsetLeft === b.offsetLeft &&
  a.offsetTop === b.offsetTop &&
  a.bottomInset === b.bottomInset;

const getInitialFrame = (): VisualViewportFrame => {
  if (typeof window === "undefined") {
    return EMPTY_FRAME;
  }

  return readVisualViewportFrame();
};

const readVisualViewportFrame = (): VisualViewportFrame => {
  if (typeof window === "undefined") {
    return EMPTY_FRAME;
  }

  const viewport = window.visualViewport;

  if (!viewport) {
    return {
      bottomInset: 0,
      height: window.innerHeight,
      offsetLeft: 0,
      offsetTop: 0,
      width: window.innerWidth
    };
  }

  return {
    bottomInset: Math.max(
      0,
      window.innerHeight - viewport.height - viewport.offsetTop
    ),
    height: viewport.height || window.innerHeight,
    offsetLeft: viewport.offsetLeft,
    offsetTop: viewport.offsetTop,
    width: viewport.width || window.innerWidth
  };
};

const useVisualViewportFrame = (enabled: boolean): VisualViewportFrame => {
  const [frame, setFrame] = useState(getInitialFrame);
  const frameRef = useRef(frame);
  const rafRef = useRef(0);

  useEffect(() => {
    frameRef.current = frame;
  }, [frame]);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      return;
    }

    const viewport = window.visualViewport;

    const publishFrame = (next: VisualViewportFrame): void => {
      if (framesEqual(frameRef.current, next)) {
        return;
      }

      frameRef.current = next;
      setFrame(next);
    };

    const syncFrame = (): void => {
      if (rafRef.current) {
        return;
      }

      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = 0;
        publishFrame(readVisualViewportFrame());
      });
    };

    // Apply immediately when a sheet opens so the first paint matches the
    // keyboard/chrome inset; subsequent events are rAF-coalesced.
    publishFrame(readVisualViewportFrame());
    window.addEventListener("resize", syncFrame);
    viewport?.addEventListener("resize", syncFrame);
    viewport?.addEventListener("scroll", syncFrame);

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }

      window.removeEventListener("resize", syncFrame);
      viewport?.removeEventListener("resize", syncFrame);
      viewport?.removeEventListener("scroll", syncFrame);
    };
  }, [enabled]);

  return frame;
};

export const getSheetViewportFrameStyle = (
  frame: VisualViewportFrame
): CSSProperties => {
  if (frame.height > 0 && frame.width > 0) {
    return {
      height: frame.height,
      left: frame.offsetLeft,
      top: frame.offsetTop,
      width: frame.width
    };
  }

  return {
    height: "100dvh",
    left: 0,
    top: 0,
    width: "100%"
  };
};

export const getSheetPanelMaxHeight = (frame: VisualViewportFrame): string =>
  frame.height > 0 ? `${Math.round(frame.height * 0.92)}px` : "92dvh";

export default useVisualViewportFrame;
