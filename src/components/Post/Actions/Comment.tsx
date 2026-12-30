import { ChatBubbleLeftIcon } from "@heroicons/react/24/outline";
import { ChatBubbleLeftIcon as ChatBubbleLeftIconSolid } from "@heroicons/react/24/solid";
import type { MouseEvent } from "react";
import { memo } from "react";
import PostActionControl from "@/components/Post/Actions/PostActionControl";
import {
  getPostActionChipGlyphFrameClassName,
  getPostActionChipPillClassName,
  getPostActionChromeToneClassName,
  type PostActionChrome,
  postActionActiveCountClassName,
  resolvePostActionIconClassName
} from "@/components/Post/Actions/postActionStyles";
import Tooltip from "@/components/Shared/UI/Tooltip";
import { buildPostAuthIntent } from "@/helpers/buildGuestAuthIntent";
import { hapticPress } from "@/helpers/haptics";
import { playIconMotion } from "@/helpers/iconMotion";
import { trackCommentFromFeed } from "@/helpers/navScrollMetrics";
import { openLoginModal } from "@/helpers/openLoginModal";
import { formatPostActionDisplayCountFull } from "@/helpers/postActionCountCap";
import { useLocale } from "@/hooks/useLocale";
import { usePostShareStats } from "@/hooks/usePostShareStats";
import type { PostFragment } from "@/indexer/generated";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import { usePostStore } from "@/store/non-persisted/post/usePostStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface CommentProps {
  chrome?: PostActionChrome;
  onCommentClick?: (post: PostFragment) => void;
  post: PostFragment;
  showCount: boolean;
}

const Comment = ({
  chrome = "default",
  onCommentClick,
  post,
  showCount
}: CommentProps) => {
  const { t } = useLocale();
  const { openCommentModal } = useNewPostModalStore();
  const { setQuotedPost } = usePostStore();
  const { currentAccount } = useAccountStore();
  const { comments: count, commentsPending } = usePostShareStats(post);
  const visibleCount = commentsPending ? 0 : count;
  const hasVisibleCount = !showCount && visibleCount > 0;
  const hasCommented =
    post.operations?.hasCommented?.optimistic ||
    post.operations?.hasCommented?.onChain;
  const iconClassName = resolvePostActionIconClassName(chrome, showCount);

  return (
    <PostActionControl
      chrome={chrome}
      className={getPostActionChromeToneClassName(
        chrome,
        "comment",
        hasCommented
      )}
      count={visibleCount}
      countClassName={hasCommented ? postActionActiveCountClassName : undefined}
      showInlineCount={!showCount}
    >
      {(countNode) => (
        <Tooltip
          content={
            commentsPending
              ? t("post.actions.comment")
              : count > 0
                ? t("post.actions.commentsCount").replace(
                    "{count}",
                    formatPostActionDisplayCountFull(count)
                  )
                : t("post.actions.comment")
          }
          placement="top"
          withDelay
        >
          <button
            aria-label={t("post.actions.comment")}
            aria-pressed={hasCommented}
            className={getPostActionChipPillClassName(chrome, hasVisibleCount)}
            data-prefetch-composer={currentAccount ? "" : undefined}
            onClick={(event: MouseEvent<HTMLButtonElement>) => {
              event.stopPropagation();
              playIconMotion(event.currentTarget.querySelector("svg"), "nod");
              if (onCommentClick) {
                hapticPress();
                onCommentClick(post);
                return;
              }
              umami.track("open_comment_composer");
              if (!currentAccount) {
                openLoginModal(buildPostAuthIntent(post, "comment"));
                return;
              }
              hapticPress();
              setQuotedPost(undefined);
              trackCommentFromFeed("modal");
              openCommentModal(post);
            }}
            type="button"
          >
            <span
              className={getPostActionChipGlyphFrameClassName(
                chrome,
                "comment"
              )}
            >
              {hasCommented ? (
                <ChatBubbleLeftIconSolid
                  aria-hidden
                  className={iconClassName}
                />
              ) : (
                <ChatBubbleLeftIcon aria-hidden className={iconClassName} />
              )}
            </span>
            {countNode}
          </button>
        </Tooltip>
      )}
    </PostActionControl>
  );
};

export default memo(Comment);
