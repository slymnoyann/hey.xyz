import { memo, useEffect, useRef } from "react";
import cx from "@/helpers/cx";
import { TABLET_MIN_WIDTH_QUERY } from "@/helpers/mobileFeedPerformance";
import "./snowfall.css";

type SnowMotion = keyof typeof DRIFTS;

/** Time (0–1), x, y (px) and turn (deg): uneven swings in one long loop. */
const DRIFTS = {
  far: [
    [0, -6, -4, -4],
    [0.119, 6, -2, -1],
    [0.217, -6, -1, 3],
    [0.331, 7, -4, -2],
    [0.456, -3, -2, 1],
    [0.55, 7, 3, 2],
    [0.668, -4, 4, -1],
    [0.778, 6, -3, 4],
    [0.884, -5, -2, 3],
    [1, -6, -4, -4]
  ],
  mid: [
    [0, -10, -4, 4],
    [0.091, 12, -5, -5],
    [0.213, -10, 2, 0],
    [0.323, 12, 3, -3],
    [0.463, -7, 3, 1],
    [0.534, 10, 6, -5],
    [0.679, -8, 2, -2],
    [0.8, 12, -7, 0],
    [0.89, -12, -1, -5],
    [1, -10, -4, 4]
  ],
  near: [
    [0, -15, 3, 77],
    [0.12, 19, 6, -52],
    [0.23, -17, -4, 20],
    [0.341, 27, -9, -82],
    [0.433, -17, 4, 33],
    [0.575, 21, 6, -3],
    [0.674, -15, 12, -29],
    [0.776, 13, -9, -43],
    [0.909, -24, -5, -59],
    [1, -15, 3, 77]
  ]
} as const;

/**
 * Slow at both ends of a swing. The interface easing only slows at the end,
 * which makes a drifting flake jerk each time it turns.
 */
const SWING_EASING = "cubic-bezier(0.42, 0, 0.58, 1)";

/** The wind carries near flakes further sideways. */
const WIND_VW: Record<SnowMotion, number> = { far: 3, mid: 6, near: 10 };

interface SnowLayer {
  motion: SnowMotion;
  /** Box height as a share of its width. */
  aspect: number;
  count: number;
  /** Seconds from top to bottom. */
  fall: [number, number];
  looks: readonly string[];
  opacity: [number, number];
  /** How many of them also show below `md`; the rest are for wide screens. */
  phone: number;
  width: [number, number];
}

/** Far to near: the closer, the larger, faster and softer. */
const LAYERS: readonly SnowLayer[] = [
  {
    // A handful of ~10 flakes per box.
    aspect: 210 / 170,
    count: 15,
    fall: [15, 21],
    looks: ["hey-snow-far-a", "hey-snow-far-b"],
    motion: "far",
    opacity: [0.55, 0.8],
    phone: 7,
    width: [150, 200]
  },
  {
    // ~5 flakes per box.
    aspect: 190 / 150,
    count: 16,
    fall: [9, 13],
    looks: ["hey-snow-mid-a", "hey-snow-mid-b"],
    motion: "mid",
    opacity: [0.7, 0.95],
    phone: 8,
    width: [130, 180]
  },
  {
    aspect: 1,
    count: 14,
    fall: [6.5, 9],
    looks: ["hey-snow-near-a", "hey-snow-near-b", "hey-snow-near-c"],
    motion: "near",
    opacity: [0.7, 0.95],
    phone: 7,
    width: [11, 19]
  },
  {
    // Out of focus, right in front of the eye.
    aspect: 1,
    count: 4,
    fall: [4.5, 6],
    looks: ["hey-snow-blur"],
    motion: "near",
    opacity: [0.3, 0.45],
    phone: 1,
    width: [28, 44]
  }
];

const GOLDEN_STEP = 0.618_034;
/**
 * Place and start time need steps of their own: with a shared one the flakes
 * line up in diagonals. This pair (the R2 sequence) fills an area evenly.
 */
const PLACE_STEP = 0.754_878;
const START_STEP = 0.569_84;

/** Evenly spread and the same on every load, without looking like a grid. */
const spread = (index: number, salt: number, step = GOLDEN_STEP): number =>
  ((index + 1) * step + salt * 0.37) % 1;

const between = ([low, high]: [number, number], ratio: number): number =>
  Number((low + (high - low) * ratio).toFixed(2));

const FLAKES = LAYERS.flatMap((layer, depth) =>
  Array.from({ length: layer.count }, (_, index) => {
    const fall = between(layer.fall, spread(index, depth + 1));
    const drift = between([26, 40], spread(index, depth + 2));
    const width = between(layer.width, spread(index, depth + 4));

    return {
      className: cx(
        "hey-snowflake",
        layer.looks[index % layer.looks.length],
        index >= layer.phone && "hidden md:block"
      ),
      drift,
      // Part of the way down already: the sky is full when the snow appears.
      driftStart: between([0, drift], spread(index, depth)),
      fall,
      fallStart: between([0, fall], spread(index, depth + 3, START_STEP)),
      isOnPhones: index < layer.phone,
      motion: layer.motion,
      style: {
        height: Math.round(width * layer.aspect),
        left: `${between([-8, 98], spread(index, depth * 1.7, PLACE_STEP))}%`,
        opacity: between(layer.opacity, spread(index, depth + 5)),
        width
      }
    };
  })
);

/**
 * `element.animate`, not CSS animations: those fire an event each time a flake
 * starts over, and React listens for it, so the snow kept waking the app many
 * times a second. These two run on the compositor alone, and the browser stops
 * them by itself while the page is hidden.
 *
 * The running ones are handed back instead of being looked up later:
 * `getAnimations()` and `getComputedStyle()` restyle the whole page first,
 * ~100 ms on a phone, and the snow starts right after the reader's first touch.
 */
const letItSnow = (sky: HTMLElement, isWide: boolean): Animation[] =>
  FLAKES.flatMap(
    ({ drift, driftStart, fall, fallStart, isOnPhones, motion }, index) => {
      const flake = sky.children[index];

      // Hidden on this screen, or no support: leave it out of the work.
      if (!flake?.animate || !(isWide || isOnPhones)) {
        return [];
      }

      const wind = WIND_VW[motion];

      return [
        flake.animate(
          { translate: [`${wind}vw -100%`, `${-wind}vw 100vh`] },
          {
            duration: fall * 1000,
            iterationStart: fallStart / fall,
            iterations: Number.POSITIVE_INFINITY
          }
        ),
        flake.animate(
          DRIFTS[motion].map(([offset, x, y, turn]) => ({
            easing: SWING_EASING,
            offset,
            transform: `translate(${x}px, ${y}px) rotate(${turn}deg)`
          })),
          {
            duration: drift * 1000,
            iterationStart: driftStart / drift,
            iterations: Number.POSITIVE_INFINITY
          }
        )
      ];
    }
  );

const SnowfallOverlay = () => {
  const skyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sky = skyRef.current;

    if (!sky) {
      return;
    }

    // Turning a phone or widening a window changes which flakes are shown.
    const wide = window.matchMedia(TABLET_MIN_WIDTH_QUERY);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let animations: Animation[] = [];
    const stop = () => {
      for (const animation of animations) {
        animation.cancel();
      }

      animations = [];
    };
    const start = () => {
      stop();

      if (!calm.matches) {
        animations = letItSnow(sky, wide.matches);
      }
    };

    start();
    wide.addEventListener("change", start);
    calm.addEventListener("change", start);

    return () => {
      wide.removeEventListener("change", start);
      calm.removeEventListener("change", start);
      stop();
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="hey-snowfall pointer-events-none fixed inset-0 z-rail select-none overflow-hidden"
      ref={skyRef}
    >
      {FLAKES.map(({ className, style }, index) => (
        <span className={className} key={index} style={style} />
      ))}
    </div>
  );
};

export default memo(SnowfallOverlay);
