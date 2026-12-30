import type { MouseEvent } from "react";
import { memo, useEffect } from "react";
import PostActionControl from "@/components/Post/Actions/PostActionControl";
import {
  getPostActionChipGlyphFrameClassName,
  getPostActionChipPillClassName,
  getPostActionChromeToneClassName,
  type PostActionChrome,
  postActionActiveCountClassName,
  resolvePostActionIconClassName
} from "@/components/Post/Actions/postActionStyles";
import { LikeIcon } from "@/components/Shared/Icons/LikeIcon";
import IconSwap from "@/components/Shared/Transitions/IconSwap";
import Tooltip from "@/components/Shared/UI/Tooltip";
import { usePostReactionAction } from "@/context/PostExclusiveReactionContext";
import { buildPostAuthIntent } from "@/helpers/buildGuestAuthIntent";
import { claimGuestAction } from "@/helpers/guestAuthIntent";
import { hapticPress } from "@/helpers/haptics";
import { openLoginModal } from "@/helpers/openLoginModal";
import { useLocale } from "@/hooks/useLocale";
import type { PostFragment } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface LikeProps {
  chrome?: PostActionChrome;
  post: PostFragment;
  showCount: boolean;
}

const Like = ({ chrome = "default", post, showCount }: LikeProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const {
    handleToggle,
    hasReacted,
    reactions: count,
    reactionsPending
  } = usePostReactionAction();

  const iconClassName = resolvePostActionIconClassName(chrome, showCount);

  // A like tapped before sign-in is finished here, on the first render that
  // has an account: signing in reloads the page, so the intent is carried in
  // sessionStorage rather than a closure that the reload would drop.
  useEffect(() => {
    if (!currentAccount) {
      return;
    }

    if (!claimGuestAction("like", post.id)) {
      return;
    }

    void handleToggle();
  }, [currentAccount, handleToggle, post.id]);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    if (!currentAccount) {
      openLoginModal(buildPostAuthIntent(post, "like"));
      return;
    }
    umami.track(hasReacted ? "unlike_post" : "like_post");
    hapticPress();
    void handleToggle();
  };

  const visibleCount = reactionsPending ? 0 : count;
  const hasVisibleCount = !showCount && visibleCount > 0;

  return (
    <PostActionControl
      chrome={chrome}
      className={getPostActionChromeToneClassName(chrome, "like", hasReacted)}
      count={visibleCount}
      countClassName={hasReacted ? postActionActiveCountClassName : undefined}
      showInlineCount={!showCount}
    >
      {(countNode) => (
        <Tooltip
          content={
            hasReacted ? t("post.actions.unlike") : t("post.actions.like")
          }
          placement="top"
          withDelay
        >
          <button
            aria-label={
              hasReacted ? t("post.actions.unlike") : t("post.actions.like")
            }
            aria-pressed={hasReacted}
            className={getPostActionChipPillClassName(chrome, hasVisibleCount)}
            onClick={handleClick}
            type="button"
          >
            <span
              className={getPostActionChipGlyphFrameClassName(chrome, "like")}
            >
              <IconSwap
                a={<LikeIcon className={iconClassName} />}
                b={<LikeIcon className={iconClassName} solid />}
                isB={hasReacted}
                motion="bloom"
              />
            </span>
            {countNode}
          </button>
        </Tooltip>
      )}
    </PostActionControl>
  );
};

export default memo(Like);
