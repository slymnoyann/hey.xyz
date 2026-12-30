import { type RefObject, useCallback, useLayoutEffect, useRef } from "react";
import { motionMs } from "@/helpers/motion";

const MARK = "[data-bridge-mark]";
const FLIGHT_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

interface Place {
  size: number;
  x: number;
  y: number;
}

const prefersStillness = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const placesOf = (card: HTMLElement): Map<string, Place> => {
  const places = new Map<string, Place>();
  const origin = card.getBoundingClientRect();

  for (const mark of card.querySelectorAll<HTMLElement>(MARK)) {
    const box = mark.getBoundingClientRect();

    places.set(mark.dataset.bridgeMark ?? "", {
      size: box.width,
      x: box.left - origin.left + box.width / 2,
      y: box.top - origin.top + box.height / 2
    });
  }

  return places;
};

/**
 * The two logos are the same two logos on every screen of a transfer, so they
 * travel: out of the form's wells to the two ends of the way, back again, and
 * past each other when the sides are swapped.
 */
const useMarkFlight = (cardRef: RefObject<HTMLElement | null>) => {
  const leftRef = useRef<Map<string, Place> | null>(null);

  /** Call right before a change that moves the logos. */
  const takeOff = useCallback(
    (isSwap = false) => {
      const card = cardRef.current;

      if (!card || prefersStillness()) {
        return;
      }

      const places = placesOf(card);
      const from = places.get("from");
      const to = places.get("to");

      if (isSwap && from && to) {
        places.set("from", to).set("to", from);
      }

      leftRef.current = places;
    },
    [cardRef]
  );

  useLayoutEffect(() => {
    const left = leftRef.current;
    const card = cardRef.current;

    if (!(left && card)) {
      return;
    }

    leftRef.current = null;

    for (const [side, place] of placesOf(card)) {
      const was = left.get(side);
      const mark = card.querySelector<HTMLElement>(
        `[data-bridge-mark="${side}"]`
      );

      if (was && mark && place.size > 0) {
        mark.animate(
          [
            {
              transform: `translate(${was.x - place.x}px, ${was.y - place.y}px) scale(${was.size / place.size})`
            },
            { transform: "none" }
          ],
          { duration: motionMs("slow") * 1.4, easing: FLIGHT_EASE }
        );
      }
    }
  });

  return takeOff;
};

/** The figure in a well and the smaller one under it, in the other unit. */
const LINES = ["figure", "worth"] as const;

interface Line {
  /** Its text's own size. */
  font: number;
  middle: number;
}

const lineOf = (
  card: HTMLElement,
  line: (typeof LINES)[number],
  side: string
): (Line & { node: HTMLElement }) | null => {
  const node = card.querySelector<HTMLElement>(
    `[data-bridge-${line}="${side}"]`
  );
  const text = node?.querySelector<HTMLElement>(".money-amount") ?? node;

  if (!(node && text)) {
    return null;
  }

  const box = node.getBoundingClientRect();

  return {
    font: Number.parseFloat(getComputedStyle(text).fontSize),
    middle: box.top + box.height / 2,
    node
  };
};

/**
 * Coins and dollars change places: what stood small under an amount grows into
 * it, and the amount shrinks to where the small one was. Two figures that are
 * the same money must not look like one that was replaced.
 */
export const useUnitTurn = (cardRef: RefObject<HTMLElement | null>) => {
  const leftRef = useRef<Map<string, Line> | null>(null);

  /** Call right before the unit changes. */
  const turn = useCallback(() => {
    const card = cardRef.current;

    if (!card || prefersStillness()) {
      return;
    }

    leftRef.current = new Map(
      ["from", "to"].flatMap((side) =>
        LINES.flatMap((line) => {
          const place = lineOf(card, line, side);

          return place ? [[`${line}:${side}`, place] as const] : [];
        })
      )
    );
  }, [cardRef]);

  useLayoutEffect(() => {
    const left = leftRef.current;
    const card = cardRef.current;

    if (!(left && card)) {
      return;
    }

    leftRef.current = null;

    for (const side of ["from", "to"]) {
      for (const line of LINES) {
        const was = left.get(
          `${line === "figure" ? "worth" : "figure"}:${side}`
        );
        const now = lineOf(card, line, side);

        if (was && now) {
          now.node.animate(
            [
              {
                opacity: 0.35,
                transform: `translateY(${was.middle - now.middle}px) scale(${was.font / now.font})`
              },
              { opacity: 1, transform: "none" }
            ],
            { duration: motionMs("slow"), easing: FLIGHT_EASE }
          );
        }
      }
    }
  });

  return turn;
};

export default useMarkFlight;
