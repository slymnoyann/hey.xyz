import { memo } from "react";
import {
  postActionIconClassName,
  postActionsFeedChipItemClassName,
  postActionsFeedChipLayoutClassName,
  postActionsFeedChipLeadingGroupClassName,
  postActionsFeedChipTrailingGroupClassName,
  postActionsFeedChipTrailingItemClassName
} from "@/components/Post/Actions/postActionStyles";
import {
  POST_ACCOUNT_CONTAINER_CLASS,
  POST_ACCOUNT_GRID_CLASS,
  POST_ACCOUNT_HANDLE_SLOT_CLASS,
  POST_ACCOUNT_NAME_SLOT_CLASS,
  POST_ACCOUNT_TIME_SLOT_CLASS
} from "@/components/Post/PostAccount";
import Skeleton from "@/components/Shared/Skeleton";
import {
  FEED_POST_ACTIONS_SHELL_CLASS,
  FEED_POST_CONTEXT_ROW_TOP_CLASS,
  FEED_POST_FRAME_PADDING_CLASS,
  FEED_POST_INNER_CONTENT_FRAME_CLASS
} from "@/data/constants";
import cn from "@/helpers/cn";
import { HEADER_ACTION_SLOT_CLASS } from "@/helpers/touchTargetStyles";

type FeedPostRowShimmerVariant = "text" | "short" | "media";

interface FeedPostRowShimmerProps {
  className?: string;
  /** First-card media slot, sized from the post Discover will paint. */
  mediaHeightPx?: number | null;
  variant?: FeedPostRowShimmerVariant;
}

const resolveVariant = (variant: FeedPostRowShimmerVariant) => {
  if (variant === "short") {
    return {
      lines: ["w-4/5 sm:w-2/3"] as const,
      showGroup: false,
      showMedia: false
    };
  }

  if (variant === "media") {
    return {
      lines: ["w-full", "w-4/5 sm:w-2/3"] as const,
      showGroup: true,
      showMedia: true
    };
  }

  return {
    lines: ["w-full", "w-11/12", "w-4/5 sm:w-2/3"] as const,
    showGroup: true,
    showMedia: false
  };
};

const FeedPostRowShimmer = ({
  className = "",
  mediaHeightPx = null,
  variant = "text"
}: FeedPostRowShimmerProps) => {
  const { lines, showGroup, showMedia } = resolveVariant(variant);

  return (
    <div
      className={cn(
        FEED_POST_FRAME_PADDING_CLASS,
        "w-full min-w-0 border-border-subtle border-b last:border-b-0",
        className
      )}
    >
      {showGroup ? (
        <div
          className={cn(
            "flex min-h-5 items-center gap-2 md:gap-3",
            FEED_POST_CONTEXT_ROW_TOP_CLASS
          )}
        >
          <Skeleton className="size-3.5 shrink-0 rounded" />
          <Skeleton className="h-3 w-28 rounded" />
        </div>
      ) : null}
      <div
        className={cn(
          "flex items-start gap-x-3 overflow-visible",
          showGroup ? "mt-0.5 pt-0" : FEED_POST_INNER_CONTENT_FRAME_CLASS
        )}
      >
        <Skeleton className="size-9 shrink-0 rounded-avatar border border-border-default md:size-11" />
        <div className="min-w-0 flex-1 overflow-visible md:w-[calc(100%-55px)]">
          <div className="flex w-full min-w-0 items-start justify-between sm:gap-x-2">
            <div className={POST_ACCOUNT_CONTAINER_CLASS}>
              <div className={POST_ACCOUNT_GRID_CLASS}>
                <Skeleton
                  className={cn(
                    POST_ACCOUNT_NAME_SLOT_CLASS,
                    "h-4 w-[5.5rem] rounded sm:w-28"
                  )}
                />
                <Skeleton
                  className={cn(
                    POST_ACCOUNT_HANDLE_SLOT_CLASS,
                    "h-3.5 w-16 rounded sm:w-20"
                  )}
                />
                <Skeleton
                  className={cn(
                    POST_ACCOUNT_TIME_SLOT_CLASS,
                    "h-3.5 w-8 rounded"
                  )}
                />
              </div>
            </div>
            <div className={HEADER_ACTION_SLOT_CLASS}>
              <Skeleton className="ml-auto size-5 rounded" />
            </div>
          </div>
          <div className="mt-1.5 space-y-1.5">
            {lines.map((widthClass, index) => (
              <Skeleton
                className={cn("h-4 rounded", widthClass)}
                key={`${widthClass}-${index}`}
              />
            ))}
          </div>
          {showMedia ? (
            mediaHeightPx ? (
              <div className="mt-3 w-full" style={{ height: mediaHeightPx }}>
                <Skeleton className="h-full w-full rounded-card border border-border-default" />
              </div>
            ) : (
              <Skeleton className="mt-3 h-40 w-full rounded-card border border-border-default sm:h-52 lg:h-64" />
            )
          ) : null}
          <div className={FEED_POST_ACTIONS_SHELL_CLASS}>
            <div className={postActionsFeedChipLayoutClassName}>
              <div className={postActionsFeedChipLeadingGroupClassName}>
                {Array.from({ length: 4 }, (_, index) => (
                  <span
                    className={cn(
                      postActionsFeedChipItemClassName,
                      "@[19rem]:px-2.5 px-1.5"
                    )}
                    key={index}
                  >
                    <Skeleton
                      className={cn(postActionIconClassName, "rounded")}
                    />
                  </span>
                ))}
              </div>
              <span className={postActionsFeedChipTrailingGroupClassName}>
                <span className={postActionsFeedChipTrailingItemClassName}>
                  <Skeleton
                    className={cn(postActionIconClassName, "rounded")}
                  />
                </span>
                <span className={postActionsFeedChipTrailingItemClassName}>
                  <Skeleton
                    className={cn(postActionIconClassName, "rounded")}
                  />
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const FEED_POST_ROW_SHIMMER_VARIANTS: FeedPostRowShimmerVariant[] = [
  "text",
  "media",
  "short",
  "text",
  "short",
  "media"
];

export default memo(FeedPostRowShimmer);
