import type { TouchEventHandler } from "react";
import { memo } from "react";
import cn from "@/helpers/cn";

interface SheetGrabberProps {
  className?: string;
  onTouchCancel?: TouchEventHandler<HTMLDivElement>;
  onTouchEnd?: TouchEventHandler<HTMLDivElement>;
  onTouchMove?: TouchEventHandler<HTMLDivElement>;
  onTouchStart?: TouchEventHandler<HTMLDivElement>;
}

/** Visual + touch affordance for sheet drag-to-dismiss (not a focus target). */
const SheetGrabber = ({
  className,
  onTouchCancel,
  onTouchEnd,
  onTouchMove,
  onTouchStart
}: SheetGrabberProps) => {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex w-full shrink-0 touch-none items-center justify-center pt-2 pb-1",
        className
      )}
      onTouchCancel={onTouchCancel}
      onTouchEnd={onTouchEnd}
      onTouchMove={onTouchMove}
      onTouchStart={onTouchStart}
    >
      <span className="h-1 w-10 rounded-full bg-text-secondary/35" />
    </div>
  );
};

export default memo(SheetGrabber);
