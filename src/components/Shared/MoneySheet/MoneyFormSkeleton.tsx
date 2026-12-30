import { AMOUNT_WELL_CLASS } from "@/components/Shared/MoneySheet/AmountParts";
import Skeleton from "@/components/Shared/Skeleton";

/** The sheet before its wallet code is there, as tall as the form. */
const MoneyFormSkeleton = () => (
  <div aria-busy="true" className="flex flex-col gap-3 p-4 sm:p-5">
    <div className={AMOUNT_WELL_CLASS}>
      <div className="flex h-4 items-center justify-between">
        <Skeleton className="h-3 w-12 rounded" />
        <Skeleton className="h-3 w-32 rounded" />
      </div>
      <div className="mt-1.5 flex h-9 items-center justify-between">
        <Skeleton className="h-7 w-20 rounded" />
        <Skeleton className="h-9 w-20 rounded-full" />
      </div>
      <div className="mt-1 flex h-4 items-center">
        <Skeleton className="h-3 w-14 rounded" />
      </div>
    </div>
    <div className="flex gap-1.5">
      {["a", "b", "c", "d"].map((key) => (
        <Skeleton className="h-7 flex-1 rounded-full" key={key} />
      ))}
    </div>
    <div className="flex h-14 flex-col justify-around px-3.25">
      <Skeleton className="h-3 w-full rounded" />
      <Skeleton className="h-3 w-full rounded" />
    </div>
    <Skeleton className="h-11 w-full rounded-full sm:h-12" />
  </div>
);

export default MoneyFormSkeleton;
