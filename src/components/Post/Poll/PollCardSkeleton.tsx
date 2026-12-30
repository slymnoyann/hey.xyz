import { POLL_CARD_FRAME_CLASS } from "@/components/Post/Poll/pollCardShared";
import Skeleton from "@/components/Shared/Skeleton";
import cn from "@/helpers/cn";

const POLL_SKELETON_OPTIONS = [0, 1, 2];

/** Structured poll loading card so slow RPC reads never paint a hollow white box. */
const PollCardSkeleton = ({ className }: { className?: string }) => (
  <div
    aria-busy="true"
    aria-hidden
    className={cn(POLL_CARD_FRAME_CLASS, "space-y-2", className)}
  >
    {POLL_SKELETON_OPTIONS.map((slot) => (
      <Skeleton className="h-11 w-full rounded-well" key={slot} />
    ))}
    <div className="mt-3 flex items-center justify-between py-1">
      <Skeleton className="h-4 w-16 rounded-full" />
      <Skeleton className="h-4 w-24 rounded-full" />
    </div>
  </div>
);

export default PollCardSkeleton;
