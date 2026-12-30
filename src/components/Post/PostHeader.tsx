import { EllipsisHorizontalIcon } from "@heroicons/react/24/outline";
import { lazy, memo, Suspense, useState } from "react";
import {
  usePostTranslateSlotPlacement,
  usePostTranslateSlotRef
} from "@/context/PostTranslateSlotContext";
import { isRepost } from "@/helpers//postHelpers";
import cn from "@/helpers/cn";
import { ICON_MUTED_HOVER_CLASS } from "@/helpers/designSystem";
import { optionalImport } from "@/helpers/lazyWithRetry";
import { OPEN_POST_MENU_EVENT } from "@/helpers/openPostMenuEvent";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import {
  HEADER_ACTION_SLOT_CLASS,
  HEADER_ICON_TOUCH_TARGET_CLASS
} from "@/helpers/touchTargetStyles";
import { useLocale } from "@/hooks/useLocale";
import usePageSettled from "@/hooks/usePageSettled";
import type {
  AnyPostFragment,
  TimelineItemFragment
} from "@/indexer/generated";
import PostAccount from "./PostAccount";

const PostMenu = lazy(() =>
  optionalImport(() => import("@/components/Post/Actions/Menu"))
);

/**
 * The overflow menu's chunk graph (mute, report, pin, tip, signless and viem
 * transaction code, ~100 KB) loaded with every post header, ahead of the
 * feed's first paint. It mounts once the page has painted, while a lightweight
 * static `...` trigger paints immediately so the card corner never looks blank
 * before hydration/settle; pressing or focusing it mounts the real menu at once.
 */
const DeferredPostMenu = ({
  post
}: {
  post: Parameters<typeof PostMenu>[0]["post"];
}) => {
  const { t } = useLocale();
  const isSettled = usePageSettled();
  const [wanted, setWanted] = useState(false);

  const staticTrigger = (
    <div className={HEADER_ACTION_SLOT_CLASS}>
      <button
        aria-label={t("post.menu.more")}
        className={cn(
          "inline-flex items-center justify-center rounded-full text-text-secondary outline-none",
          HEADER_ICON_TOUCH_TARGET_CLASS,
          ICON_MUTED_HOVER_CLASS
        )}
        onClick={(event) => {
          stopEventPropagation(event);
          setWanted(true);
          window.requestAnimationFrame(() => {
            window.dispatchEvent(
              new CustomEvent(OPEN_POST_MENU_EVENT, {
                detail: { postId: post.id }
              })
            );
          });
        }}
        onFocus={() => setWanted(true)}
        onPointerDown={() => setWanted(true)}
        type="button"
      >
        <EllipsisHorizontalIcon aria-hidden className="size-icon-lg" />
      </button>
    </div>
  );

  if (!isSettled && !wanted) {
    return staticTrigger;
  }

  return (
    <Suspense fallback={staticTrigger}>
      <PostMenu post={post} touchTarget="header" />
    </Suspense>
  );
};

interface PostHeaderProps {
  timelineItem?: TimelineItemFragment;
  post: AnyPostFragment;
  quoted?: boolean;
  showTimestamp?: boolean;
}

const PostHeader = ({
  timelineItem,
  post,
  quoted = false,
  showTimestamp = true
}: PostHeaderProps) => {
  const targetPost = isRepost(post) ? post?.repostOf : post;
  const translateSlotPlacement = usePostTranslateSlotPlacement();
  const translateSlotRef = usePostTranslateSlotRef();
  // A quote keeps its own inline control; only the post's own header hosts it.
  const headerTranslateSlotRef =
    !quoted && translateSlotPlacement === "header" ? translateSlotRef : null;

  if (!targetPost?.author) {
    return null;
  }

  const rootPost = timelineItem ? timelineItem?.primary : targetPost;
  const account = timelineItem ? rootPost?.author : targetPost.author;
  const timestamp = timelineItem ? rootPost?.timestamp : targetPost.timestamp;

  if (!account) {
    return null;
  }

  return (
    // The icons on the right bring their own air: a wide gap here cut the
    // handle short beside 27px of nothing.
    <div className="flex w-full min-w-0 items-start justify-between sm:gap-x-2">
      <PostAccount
        account={account}
        post={targetPost}
        showTimestamp={showTimestamp}
        timestamp={timestamp}
      />
      {!post.isDeleted && !quoted ? (
        <div className="flex shrink-0 items-start gap-x-1">
          {headerTranslateSlotRef ? (
            <span
              className="relative h-5 w-8 shrink-0 empty:hidden sm:w-10"
              data-translate-slot
              ref={headerTranslateSlotRef}
            />
          ) : null}
          <DeferredPostMenu post={targetPost} />
        </div>
      ) : null}
    </div>
  );
};

export default memo(PostHeader);
