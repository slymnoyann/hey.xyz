import { memo } from "react";
import Skeleton from "@/components/Shared/Skeleton";
import cn from "@/helpers/cn";

interface SmallSingleAccountShimmerProps {
  hideSlug?: boolean;
  smallAvatar?: boolean;
}

const SmallSingleAccountShimmer = ({
  hideSlug = false,
  smallAvatar = false
}: SmallSingleAccountShimmerProps) => {
  return (
    <div className="flex items-center space-x-2">
      <Skeleton
        className={cn(
          smallAvatar ? "size-4" : "size-6",
          "rounded-avatar border border-border-default"
        )}
      />
      <Skeleton className="h-4 w-28 rounded" />
      {hideSlug ? null : <Skeleton className="h-3.5 w-20 rounded" />}
    </div>
  );
};

export default memo(SmallSingleAccountShimmer);
