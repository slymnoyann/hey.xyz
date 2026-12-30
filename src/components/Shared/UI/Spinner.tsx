import { cva, type VariantProps } from "class-variance-authority";
import { memo, useEffect, useRef, useState } from "react";
import cn from "@/helpers/cn";

const SHOW_DELAY_MS = 300;
const MIN_VISIBLE_MS = 500;

const spinnerVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center text-brand-text",
  {
    defaultVariants: { size: "md" },
    variants: {
      size: {
        md: "size-8",
        sm: "size-6",
        xs: "size-4"
      }
    }
  }
);

/** In viewBox units (32x32), so the drawn line is 2.25, 2 and 1.6 px. */
const STROKE_WIDTH = {
  md: 2.25,
  sm: 2.67,
  xs: 3.2
} as const;

interface SpinnerProps extends VariantProps<typeof spinnerVariants> {
  className?: string;
}

/**
 * Holds a spinner off-screen until the work has lasted 300ms, then keeps it
 * up for at least 500ms so a fast success never flashes a loader.
 */
export const useSpinnerVisibility = (active: boolean): boolean => {
  const [visible, setVisible] = useState(false);
  const shownAtRef = useRef<number | null>(null);

  useEffect(() => {
    let timeoutId = 0;

    if (active) {
      if (shownAtRef.current !== null) {
        return;
      }

      timeoutId = window.setTimeout(() => {
        shownAtRef.current = performance.now();
        setVisible(true);
      }, SHOW_DELAY_MS);

      return () => window.clearTimeout(timeoutId);
    }

    if (shownAtRef.current === null) {
      return;
    }

    const remaining = Math.max(
      0,
      MIN_VISIBLE_MS - (performance.now() - shownAtRef.current)
    );

    timeoutId = window.setTimeout(() => {
      shownAtRef.current = null;
      setVisible(false);
    }, remaining);

    return () => window.clearTimeout(timeoutId);
  }, [active]);

  return visible;
};

const Spinner = ({ className, size }: SpinnerProps) => {
  const strokeWidth = STROKE_WIDTH[size ?? "md"];

  return (
    <span
      aria-hidden="true"
      className={cn(spinnerVariants({ size }), className)}
    >
      <svg
        aria-hidden="true"
        className="hey-spinner-ring size-full overflow-visible"
        viewBox="0 0 32 32"
      >
        <circle
          cx="16"
          cy="16"
          fill="none"
          r="13.5"
          stroke="currentColor"
          strokeOpacity={0.14}
          style={{ strokeWidth }}
        />
        <circle
          className="hey-spinner-arc"
          cx="16"
          cy="16"
          fill="none"
          pathLength={100}
          r="13.5"
          stroke="currentColor"
          strokeDasharray="18 82"
          strokeLinecap="round"
          style={{ strokeWidth }}
        />
      </svg>
    </span>
  );
};

export default memo(Spinner);
