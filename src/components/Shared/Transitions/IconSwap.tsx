import { memo, type ReactNode } from "react";
import cn from "@/helpers/cn";
import type { IconMotion } from "@/helpers/iconMotion";
import { useActivateMotion } from "@/hooks/useActivateMotion";

interface IconSwapProps {
  a: ReactNode;
  b: ReactNode;
  className?: string;
  isB: boolean;
  /** Motion recipe when becoming active. Default `pop`. */
  motion?: IconMotion;
  /** Play activate motion when `isB` flips on. Default true. */
  withPop?: boolean;
}

const IconSwap = ({
  a,
  b,
  className,
  isB,
  motion: motionRecipe = "pop",
  withPop = true
}: IconSwapProps) => {
  const elementRef = useActivateMotion<HTMLSpanElement>(
    isB,
    motionRecipe,
    withPop
  );

  return (
    <span
      className={cn("t-icon-swap", className)}
      data-state={isB ? "b" : "a"}
      ref={elementRef}
    >
      <span className="t-icon" data-icon="a">
        {a}
      </span>
      <span className="t-icon" data-icon="b">
        {b}
      </span>
    </span>
  );
};

export default memo(IconSwap);
