import Skeleton from "@/components/Shared/Skeleton";
import {
  FEED_LINK_PREVIEW_RICH_COVER_CLASS,
  FEED_LINK_PREVIEW_RICH_FRAME_CLASS
} from "@/data/constants";
import cn from "@/helpers/cn";
import { isPlatformOembedUrl } from "@/helpers/linkOembed";
import { readRememberedLinkPreviewShape } from "@/helpers/linkUnfurlMemory";

interface LinkPreviewCardSkeletonProps {
  className?: string;
  url?: string | null;
}

const LinkPreviewCardSkeleton = ({
  className,
  url = null
}: LinkPreviewCardSkeletonProps) => {
  // Platform oEmbed payloads always carry a thumbnail, and so does a site whose
  // last preview had one: reserve the rich cover up front instead of growing
  // the card by a whole image once the payload lands.
  if (
    url &&
    (isPlatformOembedUrl(url) || readRememberedLinkPreviewShape(url) === "rich")
  ) {
    return (
      <div
        aria-busy="true"
        aria-hidden
        className={cn(FEED_LINK_PREVIEW_RICH_FRAME_CLASS, className)}
      >
        <Skeleton
          className={cn(FEED_LINK_PREVIEW_RICH_COVER_CLASS, "rounded-none")}
        />
        <div className="flex flex-col gap-1.5 border-border-subtle border-t px-3 py-3">
          <Skeleton className="h-5 w-5/6 rounded" />
          <Skeleton className="h-4 w-2/3 rounded" />
          <div className="mt-0.5 flex items-center gap-2">
            <Skeleton className="size-4 shrink-0 rounded" />
            <Skeleton className="h-3.5 w-1/3 rounded" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      aria-busy="true"
      aria-hidden
      className={cn(
        FEED_LINK_PREVIEW_RICH_FRAME_CLASS,
        "flex items-center gap-3 px-3 py-2.5",
        className
      )}
    >
      <Skeleton className="size-10 shrink-0 rounded-control" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <Skeleton className="h-3 w-1/3 rounded" />
        <Skeleton className="h-4 w-2/3 rounded" />
      </div>
    </div>
  );
};

export default LinkPreviewCardSkeleton;
