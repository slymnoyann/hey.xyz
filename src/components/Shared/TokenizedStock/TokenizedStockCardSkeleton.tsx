import Skeleton from "@/components/Shared/Skeleton";
import {
  STOCK_CARD_CLASS,
  STOCK_CARD_CONTROLS_CLASS
} from "@/components/Shared/TokenizedStock/tokenizedStockCardLayout";
import cn from "@/helpers/cn";

interface TokenizedStockCardSkeletonProps {
  className?: string;
  /** The post names more than one stock: a row to pick from sits on top. */
  hasTabs?: boolean;
}

/**
 * The card's outline, row for row and pixel for pixel, so nothing moves when it
 * fills. The server draws the same one (`public/og/serverViewStock*.html`); a
 * test holds the two together.
 */
const TokenizedStockCardSkeleton = ({
  className,
  hasTabs = false
}: TokenizedStockCardSkeletonProps) => (
  <div aria-busy="true" aria-hidden className={cn(STOCK_CARD_CLASS, className)}>
    {hasTabs ? (
      <div className="-mt-1 mb-3 flex gap-1.5 overflow-hidden py-1">
        <Skeleton className="h-8 w-24 shrink-0 rounded-full" />
        <Skeleton className="h-8 w-24 shrink-0 rounded-full" />
        <Skeleton className="h-8 w-24 shrink-0 rounded-full" />
      </div>
    ) : null}
    <div className="flex h-10 items-center gap-3">
      <Skeleton className="size-10 shrink-0 rounded-control" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <Skeleton className="h-4 w-28 max-w-full rounded" />
        <Skeleton className="h-3 w-20 max-w-full rounded" />
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <Skeleton className="h-4.5 w-20 rounded" />
        <Skeleton className="h-3.5 w-14 rounded-full" />
      </div>
    </div>
    <Skeleton className="mt-5 h-28 w-full rounded-control" />
    <div className="mt-1.5 flex h-4 items-center justify-between">
      <Skeleton className="h-3 w-12 rounded" />
      <Skeleton className="h-3 w-12 rounded" />
    </div>
    <div className={STOCK_CARD_CONTROLS_CLASS}>
      <Skeleton className="h-9 @lg/stock:min-w-0 @lg/stock:flex-1 rounded-full" />
      <div className="flex gap-2">
        <Skeleton className="@lg/stock:h-9 h-11 @lg/stock:w-18 @lg/stock:flex-none flex-1 rounded-full" />
        <Skeleton className="@lg/stock:h-9 h-11 @lg/stock:w-18 @lg/stock:flex-none flex-1 rounded-full" />
      </div>
    </div>
  </div>
);

export default TokenizedStockCardSkeleton;
