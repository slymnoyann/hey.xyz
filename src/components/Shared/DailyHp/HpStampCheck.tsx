import { memo } from "react";
import cn from "@/helpers/cn";

interface HpStampCheckProps {
  className?: string;
}

/**
 * The Hey check as a stamp: a solid brand disc with a white tick. Drawn rather
 * than borrowed from Heroicons so the tick stays white in both themes.
 */
const HpStampCheck = ({ className }: HpStampCheckProps) => {
  return (
    <svg
      aria-hidden
      className={cn("block", className)}
      fill="none"
      viewBox="0 0 48 48"
    >
      <title>HP claimed</title>
      <circle className="fill-brand-500" cx="24" cy="24" r="24" />
      <path
        className="stroke-white"
        d="m13 24.5 7.5 7.5L35 15.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="5"
      />
    </svg>
  );
};

export default memo(HpStampCheck);
