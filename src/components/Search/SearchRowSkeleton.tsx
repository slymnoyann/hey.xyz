import {
  SEARCH_ROW_BODY_CLASS,
  SEARCH_ROW_HEAD_CLASS
} from "@/components/Search/searchRow";
import Skeleton from "@/components/Shared/Skeleton";
import cn from "@/helpers/cn";

interface SearchRowSkeletonProps {
  hasAction?: boolean;
  hasText?: boolean;
  /** Communities have square corners, people round ones. */
  isCommunity?: boolean;
}

/** One row before it is known, line for line as tall as the row it becomes. */
const SearchRowSkeleton = ({
  hasAction = true,
  hasText = false,
  isCommunity = false
}: SearchRowSkeletonProps) => (
  <div className={SEARCH_ROW_BODY_CLASS}>
    <Skeleton
      className={cn(
        "size-11 shrink-0",
        isCommunity ? "rounded-control" : "rounded-avatar"
      )}
    />
    <div className="min-w-0 flex-1">
      <div className={SEARCH_ROW_HEAD_CLASS}>
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-3.5 w-32 max-w-full rounded" />
          <Skeleton className="h-3 w-24 max-w-full rounded" />
        </div>
        {hasAction ? (
          <Skeleton className="h-9 w-[4.5rem] shrink-0 rounded-full sm:h-10" />
        ) : null}
      </div>
      {hasText ? (
        <div className="mt-0.5 flex h-9 flex-col justify-around">
          <Skeleton className="h-3 w-full rounded" />
          <Skeleton className="h-3 w-3/5 rounded" />
        </div>
      ) : null}
    </div>
  </div>
);

export default SearchRowSkeleton;
