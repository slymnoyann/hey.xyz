import {
  AMOUNT_WELL_CLASS,
  WellSeam
} from "@/components/Shared/MoneySheet/AmountParts";
import Skeleton from "@/components/Shared/Skeleton";

/** The buy side of the sheet, row for row, so it fills without moving. */
const TokenizedStockTradeSkeleton = () => (
  <div aria-busy="true" className="space-y-3 p-4 sm:p-5">
    <Skeleton className="h-11 w-full rounded-full" />
    <div className="mt-4 flex gap-1.5">
      {["25", "50", "75", "max"].map((slot) => (
        <Skeleton className="h-7 flex-1 rounded-full" key={slot} />
      ))}
    </div>
    <div className="mt-2.5">
      <div className={AMOUNT_WELL_CLASS}>
        <div className="flex h-4 items-center justify-between gap-2">
          <Skeleton className="h-3 w-16 rounded" />
          <Skeleton className="h-3 w-28 rounded" />
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <Skeleton className="h-8 w-28 rounded-control" />
          <Skeleton className="h-8 w-24 shrink-0 rounded-full" />
        </div>
      </div>
      <WellSeam>
        <Skeleton className="size-9 rounded-full" />
      </WellSeam>
      <div className={AMOUNT_WELL_CLASS}>
        <div className="flex h-4 items-center">
          <Skeleton className="h-3 w-16 rounded" />
        </div>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <Skeleton className="h-8 w-32 rounded-control" />
          <Skeleton className="h-8 w-24 shrink-0 rounded-full" />
        </div>
        <div className="mt-1 flex h-4 items-center">
          <Skeleton className="h-3 w-14 rounded" />
        </div>
      </div>
    </div>
    <div>
      {["price", "impact", "source"].map((slot) => (
        <div
          className="flex h-7 items-center justify-between px-3.25"
          key={slot}
        >
          <Skeleton className="h-3 w-20 rounded" />
          <Skeleton className="h-3 w-16 rounded" />
        </div>
      ))}
    </div>
    <Skeleton className="h-11 w-full rounded-full sm:h-12" />
    <div className="flex h-7 items-end border-border-subtle border-t">
      <Skeleton className="h-3 w-4/5 rounded" />
    </div>
  </div>
);

export default TokenizedStockTradeSkeleton;
