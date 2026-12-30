import { type RefObject, startTransition, useEffect, useState } from "react";

interface UseProgressiveRowCountOptions {
  /** Rows painted in the same commit that receives the data. */
  initial?: number;
  scrollRootRef?: RefObject<HTMLElement | null> | null;
  /** Rows added each time the reader comes near the end of the painted rows. */
  step?: number;
}

/** About three phone screens: rows exist well before a fast scroll gets there. */
const LOOKAHEAD_PX = 2400;

/**
 * Feeds arrive as 10–50 rows at once and every row mounts an avatar, a body and
 * an action row. This budget paints the viewport head with the data, then adds
 * rows while the end of the painted list is within `LOOKAHEAD_PX` of the
 * viewport. Rows nobody scrolls to are never built: mounting all of them kept
 * a phone's main thread busy for seconds after the first paint.
 *
 * The count only grows, so a painted row never unmounts. Each step waits for
 * an observer callback, which leaves the browser a frame to paint and to
 * answer input in between.
 *
 * A step lands about three screens ahead of the reader, so it renders in a
 * transition: mounting three rows took ~20 ms on a phone, and as an urgent
 * update that blocked the scroll frame it was triggered from.
 */
const useProgressiveRowCount = (
  total: number,
  { initial = 4, scrollRootRef, step = 3 }: UseProgressiveRowCountOptions = {}
): { count: number; endRef: (node: HTMLElement | null) => void } => {
  const [count, setCount] = useState(() => Math.min(total, initial));
  const [end, setEnd] = useState<HTMLElement | null>(null);
  // The commit that receives the first rows paints the head right away.
  const painted = Math.min(Math.max(count, initial), total);

  useEffect(() => {
    if (!end || painted >= total) {
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      setCount(total);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          const next = Math.min(total, painted + step);
          startTransition(() => setCount(next));
        }
      },
      {
        root: scrollRootRef?.current ?? null,
        rootMargin: `${LOOKAHEAD_PX}px 0px`
      }
    );
    observer.observe(end);

    return () => observer.disconnect();
  }, [end, painted, scrollRootRef, step, total]);

  return { count: painted, endRef: setEnd };
};

export default useProgressiveRowCount;
