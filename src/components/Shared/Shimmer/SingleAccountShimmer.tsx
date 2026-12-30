import { memo, useEffect } from "react";
import { preloadAccountRowBio } from "@/components/Shared/Account/AccountRow/loadBio";
import Skeleton from "@/components/Shared/Skeleton";
import cn from "@/helpers/cn";

interface SingleAccountShimmerProps {
  className?: string;
  /** Matches `SingleAccount compactAvatar`: 36px avatar, tighter gap. */
  compactAvatar?: boolean;
  isBig?: boolean;
  showBio?: boolean;
  showFollowUnfollowButton?: boolean;
}

const FOLLOW_BUTTON_SHIMMER_CLASS =
  "min-h-9 w-[4.75rem] shrink-0 rounded-full sm:min-h-10";

const SingleAccountShimmer = ({
  className = "",
  compactAvatar = false,
  isBig = false,
  showBio = false,
  showFollowUnfollowButton = false
}: SingleAccountShimmerProps) => {
  // A list that will show bios is about to need the bio chunk: fetch it while
  // the shimmer is up so the rows paint with their bio instead of growing.
  useEffect(() => {
    if (showBio) {
      preloadAccountRowBio();
    }
  }, [showBio]);

  return (
    <div className={cn("flex min-w-0 flex-col gap-y-2", className)}>
      <div className="flex min-h-9 min-w-0 items-center justify-between gap-2 sm:min-h-10">
        <div
          className={cn(
            "flex min-w-0 flex-1 items-center",
            compactAvatar ? "gap-x-2.5" : "gap-x-3"
          )}
        >
          <Skeleton
            className={cn(
              isBig ? "size-14" : compactAvatar ? "size-9" : "size-11",
              "shrink-0 rounded-avatar border border-border-default"
            )}
          />
          <div className="min-w-0 flex-1 space-y-1">
            <Skeleton className="h-4 w-28 max-w-full rounded" />
            <Skeleton className="h-3.5 w-20 max-w-full rounded" />
          </div>
        </div>
        {showFollowUnfollowButton ? (
          <Skeleton className={FOLLOW_BUTTON_SHIMMER_CLASS} />
        ) : null}
      </div>
      {showBio ? (
        // Two lines: most bios wrap, so a one-line bar made every row grow
        // when the list replaced the shimmer.
        <div className="mt-2 space-y-1.5">
          <Skeleton className="h-3.5 w-full max-w-sm rounded" />
          <Skeleton className="h-3.5 w-2/3 max-w-xs rounded" />
        </div>
      ) : null}
    </div>
  );
};

export default memo(SingleAccountShimmer);
