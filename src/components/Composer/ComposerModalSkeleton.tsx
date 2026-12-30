import Skeleton from "@/components/Shared/Skeleton";

const ComposerModalSkeleton = () => (
  <div aria-busy="true">
    <div className="flex min-h-[7.5rem] items-start gap-3 px-4 pt-4 pb-3 sm:px-5">
      <Skeleton className="size-11 shrink-0 rounded-avatar" />
      <div className="min-w-0 flex-1 space-y-2.5 pt-1.5">
        <Skeleton className="h-4 w-3/4 rounded" />
        <Skeleton className="h-4 w-1/2 rounded" />
      </div>
    </div>
    <div className="flex items-center justify-between border-border-default border-t px-3 pt-2 pb-[max(0.875rem,env(safe-area-inset-bottom,0px))] sm:px-5 sm:pb-4">
      <div className="flex items-center gap-0 sm:gap-0.5 sm:pl-12">
        {[0, 1, 2, 3, 4].map((slot) => (
          <div
            className="flex h-11 w-9 items-center justify-center sm:size-10"
            key={slot}
          >
            <Skeleton className="size-5 rounded" />
          </div>
        ))}
      </div>
      <Skeleton className="h-10 w-24 rounded-full" />
    </div>
  </div>
);

export default ComposerModalSkeleton;
