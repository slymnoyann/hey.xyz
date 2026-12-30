import { memo, useEffect, useState } from "react";
import FeedPostsShimmer from "@/components/Shared/FeedPostsShimmer";
import Skeleton from "@/components/Shared/Skeleton";
import type { RouteSkeletonFamily } from "@/helpers/routeSkeletonFamily";

/**
 * Fallback for lazy route chunks in the inline outlet.
 *
 * A skeleton on its own would add another flash for fast navigations, so it
 * only mounts after a short delay: quick chunks still go straight to content.
 *
 * Height policy: the wrapper is capped, never given a floor. Measured page
 * heights put the shortest real page at 900px, and every family below stays
 * under the 640px cap, so the skeleton can only ever grow the page downwards.
 * A `min-h` would force it taller than a short page and bring back the jump.
 */
export const ROUTE_SHIMMER_DELAY_MS = 200;

/** text + media + short rows measure 139 + 385 + 85 = 609px. */
const FEED_SHIMMER_ROW_COUNT = 3;
/** GroupedListRow is min-h-9 / sm:min-h-11; six rows cover the shortest page. */
const FORM_SHIMMER_ROW_COUNT = 6;
const PROSE_SHIMMER_LINE_WIDTHS = ["w-full", "w-11/12", "w-full", "w-4/5"];

const FormShellShimmer = () => (
  <>
    <Skeleton className="mb-3 h-3.5 w-28 rounded" />
    <div className="space-y-px">
      {Array.from({ length: FORM_SHIMMER_ROW_COUNT }, (_, index) => (
        <div
          className="flex min-h-9 items-center gap-3 sm:min-h-11"
          key={`form-row-${index}`}
        >
          <Skeleton className="size-5 shrink-0 rounded" />
          <Skeleton className="h-3.5 w-32 rounded" />
        </div>
      ))}
    </div>
  </>
);

const CardsShellShimmer = () => (
  <>
    <Skeleton className="h-28 w-full rounded-control" />
    <div className="mt-3 space-y-2">
      <Skeleton className="h-3 w-2/3 rounded" />
      <Skeleton className="h-3 w-1/2 rounded" />
    </div>
    <Skeleton className="mt-3 h-24 w-full rounded-control" />
  </>
);

const ProseShellShimmer = () => (
  <>
    <Skeleton className="h-7 w-44 rounded" />
    <div className="mt-4 space-y-2.5">
      {PROSE_SHIMMER_LINE_WIDTHS.map((width, index) => (
        <Skeleton
          className={`h-3 ${width} rounded`}
          key={`prose-line-${index}`}
        />
      ))}
    </div>
  </>
);

interface RouteShellShimmerProps {
  family?: RouteSkeletonFamily;
}

const RouteShellShimmer = ({ family = "cards" }: RouteShellShimmerProps) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timeoutId = window.setTimeout(
      () => setIsVisible(true),
      ROUTE_SHIMMER_DELAY_MS
    );

    return () => window.clearTimeout(timeoutId);
  }, []);

  if (!isVisible) {
    return null;
  }

  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className={
        family === "feed"
          ? "max-h-[40rem] w-full max-w-[42rem] overflow-hidden pt-4"
          : "max-h-[40rem] w-full max-w-[42rem] overflow-hidden px-5 pt-4"
      }
      data-route-shimmer
      data-route-shimmer-family={family}
    >
      {family === "feed" ? (
        <FeedPostsShimmer
          count={FEED_SHIMMER_ROW_COUNT}
          fillViewport={false}
          hideCard
        />
      ) : family === "form" ? (
        <FormShellShimmer />
      ) : family === "prose" ? (
        <ProseShellShimmer />
      ) : (
        <CardsShellShimmer />
      )}
    </div>
  );
};

export default memo(RouteShellShimmer);
