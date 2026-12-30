import Skeleton from "@/components/Shared/Skeleton";

/*
  The dialog used to open on a spinner and then grow by ~200px once the auth
  chunk and the wallet layer arrived, which read as a jump: the panel was
  re-measured and repositioned twice on the way in. This placeholder repeats
  the guest form's footprint (step line, heading, wallet rows, terms line) at
  the same heights, so the panel opens at its final size and the real form
  swaps in without moving it.
*/
const AuthDialogSkeleton = () => (
  <div aria-busy="true" className="space-y-4 md:space-y-5">
    <div className="space-y-2">
      <Skeleton className="h-6 w-40 rounded" />
      <Skeleton className="h-[18px] w-full rounded" />
    </div>
    <div className="space-y-3">
      {[0, 1].map((slot) => (
        <div
          className="flex h-[50px] w-full items-center justify-between rounded-control border border-border-default px-4"
          key={slot}
        >
          <Skeleton className="h-4 w-32 rounded" />
          <Skeleton className="size-6 shrink-0 rounded-full" />
        </div>
      ))}
      <Skeleton className="h-[18px] w-1/2 rounded" />
    </div>
    <div className="border-border-subtle border-t pt-3">
      <Skeleton className="mx-auto h-4 w-44 rounded" />
    </div>
  </div>
);

export default AuthDialogSkeleton;
