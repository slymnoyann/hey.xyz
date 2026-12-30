import { memo } from "react";
import Skeleton from "@/components/Shared/Skeleton";
import { FEED_POST_FRAME_PADDING_CLASS } from "@/data/constants";
import cn from "@/helpers/cn";
import { FEED_CARD_SQUARE_CLASS } from "@/helpers/surfaceLayers";

interface CommentFeedShimmerProps {
  className?: string;
  count?: number;
}

/**
 * Comment-panel placeholder. Every wait state on the post page (cold shell,
 * lazy chunk, first GraphQL page) renders this same block so the panel keeps a
 * single shape instead of swapping a blank box for a full-viewport shimmer.
 *
 * Rows are drawn with `Skeleton` directly (not the feed row shimmer) because
 * that module is a shared chunk: importing it here would add a request to the
 * post chunk graph before the cold shell can paint.
 */
const CommentRowShimmer = () => (
  <div
    className={cn(
      FEED_POST_FRAME_PADDING_CLASS,
      "w-full min-w-0 border-border-subtle border-b pt-3 last:border-b-0"
    )}
  >
    <div className="flex items-start gap-x-3 pt-2">
      <Skeleton className="size-9 shrink-0 rounded-avatar border border-border-default md:size-11" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-x-2">
            <Skeleton className="h-4 w-24 rounded" />
            <Skeleton className="h-3.5 w-16 rounded" />
            <Skeleton className="h-3.5 w-8 rounded" />
          </div>
          <Skeleton className="size-5 shrink-0 rounded" />
        </div>
        <div className="mt-1.5 space-y-1.5">
          <Skeleton className="h-4 w-full rounded" />
          <Skeleton className="h-4 w-3/5 rounded" />
        </div>
        <div className="mt-0 flex items-center justify-between gap-2 md:mt-1 md:pb-1">
          <div className="grid max-w-md flex-1 grid-cols-4 items-center">
            {Array.from({ length: 4 }, (_, index) => (
              <span
                className="inline-flex h-11 items-center md:h-9"
                key={index}
              >
                <Skeleton className="size-[18px] rounded" />
              </span>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <span className="inline-flex size-9 items-center justify-center">
              <Skeleton className="size-[18px] rounded" />
            </span>
            <span className="inline-flex size-9 items-center justify-center">
              <Skeleton className="size-[18px] rounded" />
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
);

const CommentFeedShimmer = ({
  className,
  count = 3
}: CommentFeedShimmerProps) => (
  <div
    aria-busy="true"
    aria-live="polite"
    className={cn(
      "border-border-subtle border-y bg-surface-raised md:shadow-none",
      FEED_CARD_SQUARE_CLASS,
      className
    )}
  >
    {Array.from({ length: count }, (_, index) => (
      <CommentRowShimmer key={index} />
    ))}
  </div>
);

export default memo(CommentFeedShimmer);
