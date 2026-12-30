import { type PointerEvent, useEffect, useLayoutEffect, useRef } from "react";
import { hapticPress } from "@/helpers/haptics";
import { cssDurationMs, motionMs } from "@/helpers/motion";
import { prefersReducedMotion } from "@/helpers/navigation/sharedElementMorph";
import type { StockPriceLine, StockPriceSpot } from "@/helpers/stockPriceLine";

/** `moving` on its own, `scrubbing` under a finger, `still` at today. */
export type WhatIfTravelState = "moving" | "scrubbing" | "still";

export interface WhatIfFrame {
  amount: number;
  spot: StockPriceSpot;
  state: WhatIfTravelState;
}

const easeInOut = (share: number): number =>
  share < 0.5 ? 4 * share ** 3 : 1 - (-2 * share + 2) ** 3 / 2;
const easeOut = (share: number): number => 1 - (1 - share) ** 3;

/**
 * Walks a point along the line and hands every frame to `paint`.
 *
 * The figures are written straight to the page rather than through state: the
 * sum changes sixty times a second while the line is being travelled, and
 * nothing else on the page depends on it.
 */
const useWhatIfTravel = ({
  amount,
  isSeen,
  line,
  paint
}: {
  amount: number;
  /** On screen: travelling where nobody looks would waste the moment. */
  isSeen: boolean;
  line: StockPriceLine | null;
  paint: (frame: WhatIfFrame) => void;
}) => {
  const at = useRef({ amount, progress: 0 });
  const frame = useRef(0);
  const lastYear = useRef(0);
  const live = useRef({ line, paint });
  live.current = { line, paint };

  const draw = (state: WhatIfTravelState) => {
    const { line: current, paint: write } = live.current;

    if (current) {
      write({
        amount: at.current.amount,
        spot: current.spotAt(at.current.progress),
        state
      });
    }
  };

  const goTo = (
    target: Partial<typeof at.current>,
    durationMs: number,
    ease: (share: number) => number
  ) => {
    cancelAnimationFrame(frame.current);
    const from = { ...at.current };
    const to = { ...from, ...target };
    const startedAt = performance.now();

    if (durationMs <= 0 || prefersReducedMotion()) {
      at.current = to;
      draw("still");
      return;
    }

    const step = (now: number) => {
      const share = Math.min(1, (now - startedAt) / durationMs);
      const eased = ease(share);
      at.current = {
        amount: from.amount + (to.amount - from.amount) * eased,
        progress: from.progress + (to.progress - from.progress) * eased
      };
      draw(share < 1 && to.progress !== from.progress ? "moving" : "still");

      if (share < 1) {
        frame.current = requestAnimationFrame(step);
      }
    };

    frame.current = requestAnimationFrame(step);
  };

  // A new line starts from the day it was bought. Painted before the browser
  // draws, so the previous company's sum never shows on it.
  useLayoutEffect(() => {
    if (!line) {
      return;
    }

    at.current = { ...at.current, progress: 0 };
    draw(isSeen ? "moving" : "still");

    if (isSeen) {
      goTo(
        { progress: 1 },
        cssDurationMs("--stock-travel-dur", 1500),
        easeInOut
      );
    }

    return () => cancelAnimationFrame(frame.current);
  }, [isSeen, line]);

  // Another sum on the same line only changes the figures.
  useEffect(() => {
    if (at.current.amount !== amount) {
      goTo(
        isSeen ? { amount, progress: 1 } : { amount },
        motionMs("slow"),
        easeOut
      );
    }
  }, [amount]);

  const scrub = (event: PointerEvent<HTMLElement>) => {
    const current = live.current.line;
    const box = event.currentTarget.getBoundingClientRect();

    if (!current || box.width <= 0) {
      return;
    }

    cancelAnimationFrame(frame.current);
    at.current = {
      amount,
      progress: Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
    };
    draw("scrubbing");

    // A tick for every year passed under the finger.
    const year = new Date(
      current.spotAt(at.current.progress).timeMs
    ).getUTCFullYear();

    if (year !== lastYear.current && event.pointerType === "touch") {
      hapticPress();
    }

    lastYear.current = year;
  };

  const release = () => {
    if (at.current.progress < 1) {
      goTo({ progress: 1 }, motionMs("slow"), easeOut);
    } else {
      draw("still");
    }
  };

  return { release, scrub };
};

export default useWhatIfTravel;
