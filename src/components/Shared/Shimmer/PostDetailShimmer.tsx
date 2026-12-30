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
  POST_ACCOUNT_NAME_SLOT_CLASS
} from "@/components/Post/PostAccount";
import Skeleton from "@/components/Shared/Skeleton";
import {
  DETAIL_POST_ACTIONS_CLASS,
  DETAIL_POST_FRAME_CLASS,
  DETAIL_POST_INNER_ROW_CLASS,
  FEED_POST_ACTIONS_SHELL_CLASS
} from "@/data/constants";
import cn from "@/helpers/cn";
import { FEED_LCP_IMAGE_SIZES } from "@/helpers/feedLcpImage";
import { markdownToReadableText } from "@/helpers/markdownToPlainText";
import {
  markShimmerImagePainted,
  srcSetUrls
} from "@/helpers/shimmerPaintedImages";
import { SURFACE_WELL_FRAMED_CLASS } from "@/helpers/surfaceLayers";
import { HEADER_ACTION_SLOT_CLASS } from "@/helpers/touchTargetStyles";
import useHeyRouteLcpMediaRef from "@/hooks/useHeyRouteLcpMediaRef";
import useHideHeyVisibleLcpStandIns from "@/hooks/useHideHeyVisibleLcpStandIns";

interface PostDetailShimmerProps {
  avatar?: string;
  className?: string;
  content?: string;
  displayName?: string;
  imageSizes?: string;
  imageSrc?: string;
  imageSrcSet?: string;
  username?: string;
  viewTransitionName?: string;
}

const formatHandle = (username: string) => {
  const handle = username.replace(/^[@#]/, "").trim();

  return handle ? `@${handle}` : "";
};

const PostDetailShimmer = ({
  avatar,
  className = "",
  content,
  displayName,
  imageSizes = FEED_LCP_IMAGE_SIZES,
  imageSrc,
  imageSrcSet,
  username,
  viewTransitionName
}: PostDetailShimmerProps) => {
  const handle = username ? formatHandle(username) : "";
  const lcpImageRef = useHeyRouteLcpMediaRef(Boolean(imageSrc));
  useHideHeyVisibleLcpStandIns(Boolean(imageSrc));

  return (
    <article
      className={cn(DETAIL_POST_FRAME_CLASS, className)}
      style={viewTransitionName ? { viewTransitionName } : undefined}
    >
      {/* Avatar matches PostAvatar (size-9, md:size-11) so the image column,
          and the LCP image in it, is the same width as in FullPost: a 4px
          wider final image counted as a new, later LCP candidate. */}
      <div className={DETAIL_POST_INNER_ROW_CLASS}>
        {avatar ? (
          <img
            alt=""
            className="size-9 shrink-0 rounded-avatar border border-border-default bg-surface-inset object-cover md:size-11"
            decoding="sync"
            fetchPriority="high"
            height={44}
            src={avatar}
            width={44}
          />
        ) : (
          <Skeleton className="size-9 shrink-0 rounded-avatar border border-border-default md:size-11" />
        )}
        <div className="min-w-0 flex-1 overflow-visible md:w-[calc(100%-55px)]">
          <div className="flex w-full min-w-0 items-start justify-between sm:gap-x-2">
            <div className={POST_ACCOUNT_CONTAINER_CLASS}>
              <div className={POST_ACCOUNT_GRID_CLASS}>
                {displayName ? (
                  <span
                    className={cn(
                      POST_ACCOUNT_NAME_SLOT_CLASS,
                      "truncate font-semibold text-sm text-text-primary sm:text-base"
                    )}
                  >
                    {displayName}
                  </span>
                ) : (
                  <Skeleton
                    className={cn(
                      POST_ACCOUNT_NAME_SLOT_CLASS,
                      "h-4 w-[5.5rem] rounded sm:w-28"
                    )}
                  />
                )}
                {handle ? (
                  <span
                    className={cn(
                      POST_ACCOUNT_HANDLE_SLOT_CLASS,
                      "truncate text-sm text-text-secondary"
                    )}
                  >
                    {handle}
                  </span>
                ) : (
                  <Skeleton
                    className={cn(
                      POST_ACCOUNT_HANDLE_SLOT_CLASS,
                      "h-3.5 w-16 rounded sm:w-20"
                    )}
                  />
                )}
              </div>
            </div>
            <div className={HEADER_ACTION_SLOT_CLASS}>
              <Skeleton className="ml-auto size-5 rounded" />
            </div>
          </div>
          {content ? (
            <p className="descender-safe mt-1.5 whitespace-pre-wrap break-words text-base leading-relaxed">
              {markdownToReadableText(content)}
            </p>
          ) : (
            <div className="mt-1.5 space-y-1.5">
              <Skeleton className="h-4 w-full rounded" />
              <Skeleton className="h-4 w-11/12 rounded" />
              <Skeleton className="h-4 w-2/3 rounded sm:w-1/2" />
            </div>
          )}
          {imageSrc ? (
            <div
              className={cn(
                "mt-3 w-full max-w-[36.0625rem] overflow-hidden",
                SURFACE_WELL_FRAMED_CLASS
              )}
            >
              {/* Same stacking wrapper as AttachmentImageTile: Chrome measures
                  an image inside it as a whole-pixel rect, so without it the
                  final tile always measured larger and became a later LCP. */}
              <div className="relative isolate overflow-hidden">
                <img
                  alt=""
                  className="relative z-local block h-auto max-h-[400px] w-full object-contain"
                  data-hey-lcp-media=""
                  decoding="sync"
                  fetchPriority="high"
                  loading="eager"
                  onLoad={(event) => {
                    markShimmerImagePainted([
                      event.currentTarget.currentSrc,
                      imageSrc,
                      ...srcSetUrls(imageSrcSet)
                    ]);
                  }}
                  ref={lcpImageRef}
                  sizes={imageSizes}
                  src={imageSrc}
                  srcSet={imageSrcSet}
                  width={577}
                />
              </div>
            </div>
          ) : null}
          <div className="mt-2.5 mb-1 flex min-h-8 items-center gap-x-3 overflow-hidden">
            <Skeleton className="h-3.5 w-24 shrink-0 rounded" />
            <Skeleton className="h-3.5 w-20 shrink-0 rounded" />
            <Skeleton className="h-3.5 w-14 shrink-0 rounded" />
          </div>
          <div className="divider" />
          <div
            className={cn(
              FEED_POST_ACTIONS_SHELL_CLASS,
              DETAIL_POST_ACTIONS_CLASS
            )}
          >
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
    </article>
  );
};

export default memo(PostDetailShimmer);
