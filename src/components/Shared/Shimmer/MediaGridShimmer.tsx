import { memo } from "react";
import Skeleton from "@/components/Shared/Skeleton";

interface MediaGridShimmerProps {
  count?: number;
}

const MediaGridShimmer = ({ count = 9 }: MediaGridShimmerProps) => (
  <div
    aria-busy="true"
    aria-live="polite"
    className="grid grid-cols-3 gap-0.5 overflow-hidden"
  >
    {Array.from({ length: count }, (_, index) => (
      <Skeleton className="aspect-square w-full rounded-none" key={index} />
    ))}
  </div>
);

export default memo(MediaGridShimmer);
