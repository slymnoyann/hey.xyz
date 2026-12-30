import { memo } from "react";
import Skeleton from "@/components/Shared/Skeleton";
import cn from "@/helpers/cn";

interface SingleGroupShimmerProps {
  className?: string;
  isBig?: boolean;
  showDescription?: boolean;
  showJoinLeaveButton?: boolean;
}

const JOIN_BUTTON_SHIMMER_CLASS =
  "min-h-9 w-[4.75rem] shrink-0 rounded-full sm:min-h-11";

const SingleGroupShimmer = ({
  className = "",
  isBig = false,
  showDescription = false,
  showJoinLeaveButton = false
}: SingleGroupShimmerProps) => {
  const showBio = showDescription;

  return (
    <div
      className={cn(
        "flex min-h-9 items-center justify-between gap-3 sm:min-h-11",
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <Skeleton
          className={cn(
            isBig ? "size-14" : "size-11",
            "shrink-0 rounded-control border border-border-default"
          )}
        />
        <div className="min-w-0 space-y-1">
          <Skeleton className="h-4 w-28 max-w-full rounded" />
          {showBio ? (
            <>
              <Skeleton className="mt-1 h-3.5 w-48 max-w-full rounded" />
              <Skeleton className="h-3.5 w-32 max-w-full rounded" />
            </>
          ) : null}
        </div>
      </div>
      {showJoinLeaveButton ? (
        <Skeleton className={JOIN_BUTTON_SHIMMER_CLASS} />
      ) : null}
    </div>
  );
};

export default memo(SingleGroupShimmer);
