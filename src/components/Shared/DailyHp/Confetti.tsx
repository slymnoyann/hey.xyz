import { type CSSProperties, memo, useMemo } from "react";
import cn from "@/helpers/cn";
import { prefersReducedMotion } from "@/helpers/prefersReducedMotion";

interface ConfettiProps {
  dense?: boolean;
}

interface ConfettiPiece {
  colorClass: string;
  delayMs: number;
  durationMs: number;
  fallPx: number;
  originX: number;
  risePx: number;
  shapeClass: string;
  spinDeg: number;
  swayPx: number;
  tiltDeg: number;
  travelPx: number;
}

const CONFETTI_COLORS = [
  "bg-brand-300",
  "bg-brand-500",
  "bg-hp-peach",
  "bg-hp-lilac",
  "bg-hp-sky",
  "bg-hp-gold",
  "bg-warning-400"
];

/** Strips flutter, squares tumble, dots and ribbons add texture. */
const CONFETTI_SHAPES = [
  "h-3 w-1.5 rounded-[1px]",
  "size-2 rounded-[2px]",
  "h-3.5 w-1 rounded-full",
  "size-1.5 rounded-full",
  "h-2.5 w-2 rounded-[1px]"
];

/** Deterministic 0..1 noise so the burst looks random but renders stably. */
const noise = (seed: number): number => {
  const value = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return value - Math.floor(value);
};

const between = (seed: number, min: number, max: number): number =>
  min + noise(seed) * (max - min);

const buildPieces = (dense: boolean): ConfettiPiece[] => {
  const count = dense ? 110 : 70;

  return Array.from({ length: count }, (_, index) => {
    // Spread the launch angle across a fan that opens upward.
    const angle = between(index + 1, -Math.PI * 0.85, -Math.PI * 0.15);
    const power = between(index + 101, 0.55, 1);

    return {
      colorClass: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
      delayMs: Math.round(between(index + 201, 0, 140)),
      durationMs: Math.round(between(index + 301, 1900, 2700)),
      fallPx: Math.round(between(index + 401, 360, 620)),
      originX: between(index + 501, 42, 58),
      risePx: Math.round(Math.abs(Math.sin(angle)) * power * 70),
      shapeClass: CONFETTI_SHAPES[index % CONFETTI_SHAPES.length],
      spinDeg: Math.round(between(index + 601, 360, 1080)),
      swayPx: Math.round(between(index + 701, -28, 28)),
      tiltDeg: Math.round(between(index + 801, 0, 180)),
      travelPx: Math.round(Math.cos(angle) * power * 260)
    };
  });
};

/**
 * Celebration-only layer: a burst from behind the title that rises, slows and
 * drifts down while each piece tumbles. It renders nothing when the OS asks for
 * reduced motion, so the modal still changes state without flying paper.
 */
const Confetti = ({ dense = false }: ConfettiProps) => {
  const reduceMotion = useMemo(() => prefersReducedMotion(), []);
  const pieces = useMemo(() => buildPieces(dense), [dense]);

  if (reduceMotion) {
    return null;
  }

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-local overflow-hidden"
    >
      {pieces.map((piece, index) => (
        <span
          className="hp-confetti-piece absolute top-16 block"
          key={index}
          style={
            {
              "--hp-confetti-delay": `${piece.delayMs}ms`,
              "--hp-confetti-duration": `${piece.durationMs}ms`,
              "--hp-confetti-fall": `${piece.fallPx}px`,
              "--hp-confetti-rise": `${piece.risePx}px`,
              "--hp-confetti-sway": `${piece.swayPx}px`,
              "--hp-confetti-x": `${piece.travelPx}px`,
              left: `${piece.originX}%`
            } as CSSProperties
          }
        >
          <span
            className={cn(
              "hp-confetti-flutter block",
              piece.shapeClass,
              piece.colorClass
            )}
            style={
              {
                "--hp-confetti-spin": `${piece.spinDeg}deg`,
                "--hp-confetti-tilt": `${piece.tiltDeg}deg`
              } as CSSProperties
            }
          />
        </span>
      ))}
    </div>
  );
};

export default memo(Confetti);
