import Skeleton from "@/components/Shared/Skeleton";
import { useLocale } from "@/hooks/useLocale";

const WhatIfTitle = ({ id }: { id: string }) => {
  const { t } = useLocale();

  return (
    <h2
      className="flex min-h-11 items-center font-bold text-2xl text-text-primary tracking-tight"
      id={id}
    >
      {t("stock.whatIf.title")}
    </h2>
  );
};

/** Row for row the height of the real thing, so nothing below it moves. */
const StockWhatIfSkeleton = ({
  isSingle = false,
  titleId
}: {
  /** One stock: no companies to pick from, no buy button. */
  isSingle?: boolean;
  titleId: string;
}) => (
  <div aria-busy="true">
    <WhatIfTitle id={titleId} />
    {isSingle ? null : (
      <div className="flex gap-2.5 overflow-hidden py-1.5">
        {["a", "b", "c", "d", "e", "f", "g", "h"].map((key) => (
          <Skeleton className="size-11 shrink-0 rounded-control" key={key} />
        ))}
      </div>
    )}
    <Skeleton className="mt-3 h-4.5 w-64 max-w-full rounded" />
    <Skeleton className="mt-1.5 h-10 w-44 rounded-control sm:h-12" />
    <Skeleton className="mt-3 h-32 w-full rounded-control sm:h-44" />
    <Skeleton className="mt-1.5 h-4 w-20 rounded" />
    <div className="mt-3 flex gap-2">
      <Skeleton className="h-9 flex-1 rounded-full" />
      <Skeleton className="h-9 flex-[1.35] rounded-full" />
    </div>
    {isSingle ? null : (
      <div className="mt-3 flex gap-2">
        <Skeleton className="h-11 flex-1 rounded-full" />
        <Skeleton className="h-11 w-28 rounded-full" />
      </div>
    )}
    <Skeleton className="mt-3 h-4 w-full rounded" />
  </div>
);

export default StockWhatIfSkeleton;
