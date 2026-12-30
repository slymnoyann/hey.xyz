import { memo } from "react";
import Skeleton from "@/components/Shared/Skeleton";

const FollowersYouKnowShimmer = () => {
  return (
    <div className="flex items-center gap-x-2 py-0">
      <div className="flex -space-x-1">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton
            className="size-5 rounded-avatar ring-2 ring-surface-raised"
            key={index}
          />
        ))}
      </div>
      <Skeleton className="h-3.5 w-52 max-w-[70%] rounded sm:w-72" />
    </div>
  );
};

export default memo(FollowersYouKnowShimmer);
