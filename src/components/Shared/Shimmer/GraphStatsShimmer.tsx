import { memo } from "react";
import Skeleton from "@/components/Shared/Skeleton";

interface GraphStatsShimmerProps {
  count: number;
}

const GraphStatsShimmer = ({ count }: GraphStatsShimmerProps) => {
  return (
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
      {Array.from({ length: count }).map((_, index) => (
        <div className="inline-flex items-baseline gap-1" key={index}>
          <Skeleton className="h-4 w-8 rounded" />
          <Skeleton className="h-3.5 w-16 rounded" />
        </div>
      ))}
    </div>
  );
};

export default memo(GraphStatsShimmer);
