import { memo } from "react";
import Skeleton from "@/components/Shared/Skeleton";
import cn from "@/helpers/cn";

interface LeaderboardTableSkeletonProps {
  authorLabel: string;
  pointsLabel: string;
  rankLabel: string;
  rewardLabel?: string;
  rows?: number;
}

/**
 * Mirrors the exact table shell, column widths, header row, avatar size, and
 * alternating zebra rhythm of the all-time and monthly leaderboard tables so
 * swapping to live rows causes zero layout jump.
 */
const LeaderboardTableSkeleton = ({
  authorLabel,
  pointsLabel,
  rankLabel,
  rewardLabel,
  rows = 10
}: LeaderboardTableSkeletonProps) => {
  const hasRewardColumn = Boolean(rewardLabel);

  return (
    <div
      aria-busy="true"
      className="min-w-0 overflow-hidden rounded-control border border-border-default"
    >
      <table className="w-full table-fixed text-left text-xs sm:text-sm">
        <colgroup>
          <col className="w-9 sm:w-10" />
          <col />
          {hasRewardColumn ? (
            <>
              <col className="w-[4.75rem] sm:w-28" />
              <col className="w-[5rem] sm:w-28" />
            </>
          ) : (
            <col className="w-[6.75rem] sm:w-36" />
          )}
        </colgroup>
        <thead className="border-border-default border-b bg-surface-inset text-sm text-text-secondary sm:text-xs">
          <tr>
            <th className="px-2 py-2.5 font-medium sm:px-4 sm:py-3">
              {rankLabel}
            </th>
            <th className="px-2 py-2.5 font-medium sm:px-4 sm:py-3">
              {authorLabel}
            </th>
            {/* The monthly tables let narrow headers wrap; the all-time one
                keeps a single line. Match each, so the header height agrees. */}
            <th
              className={cn(
                "px-2 py-2.5 text-right font-medium leading-tight sm:px-4 sm:py-3",
                !hasRewardColumn && "whitespace-nowrap"
              )}
            >
              {pointsLabel}
            </th>
            {hasRewardColumn ? (
              <th className="px-2 py-2.5 text-right font-medium leading-tight sm:px-4 sm:py-3">
                {rewardLabel}
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, index) => (
            <tr
              className={cn(
                "border-border-default border-b last:border-b-0",
                index % 2 === 0 ? "bg-surface-raised" : "bg-surface-inset/60"
              )}
              key={`leaderboard-row-skeleton-${index}`}
            >
              <td className="px-2 py-2.5 sm:px-4 sm:py-3">
                <Skeleton className="h-3.5 w-4 rounded" />
              </td>
              <td className="min-w-0 px-2 py-2.5 sm:px-4 sm:py-3">
                <div className="flex min-w-0 items-center gap-2">
                  <Skeleton className="size-8 shrink-0 rounded-avatar sm:size-9" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Skeleton className="h-3.5 w-24 max-w-[70%] rounded" />
                    <Skeleton className="h-3 w-16 max-w-[50%] rounded" />
                  </div>
                </div>
              </td>
              <td className="px-2 py-2.5 text-right sm:px-4 sm:py-3">
                <Skeleton className="ml-auto h-3.5 w-14 rounded" />
              </td>
              {hasRewardColumn ? (
                <td className="px-2 py-2.5 text-right sm:px-4 sm:py-3">
                  <Skeleton className="ml-auto h-3.5 w-14 rounded" />
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default memo(LeaderboardTableSkeleton);
