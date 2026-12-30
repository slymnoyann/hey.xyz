import { useState } from "react";
import PostActionControl from "@/components/Post/Actions/PostActionControl";
import {
  getPostActionChipGlyphFrameClassName,
  getPostActionChipPillClassName,
  getPostActionChromeToneClassName,
  isPostActionChipChrome,
  type PostActionChrome,
  postActionActiveCountClassName,
  resolvePostActionIconClassName
} from "@/components/Post/Actions/postActionStyles";
import { RepostIcon } from "@/components/Shared/Icons/RepostIcon";
import Spinner from "@/components/Shared/UI/Spinner";
import Tooltip from "@/components/Shared/UI/Tooltip";
import { buildPostAuthIntent } from "@/helpers/buildGuestAuthIntent";
import cn from "@/helpers/cn";
import { isPostInteractionValidationPermitted } from "@/helpers/isPostInteractionValidationPermitted";
import { openLoginModal } from "@/helpers/openLoginModal";
import { isRepost } from "@/helpers/postHelpers";
import { sanitizePostStatCount } from "@/helpers/sanitizePostStatCount";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useActivateMotion } from "@/hooks/useActivateMotion";
import { createMenuLoader, useLazyMenu } from "@/hooks/useLazyMenu";
import { useLocale } from "@/hooks/useLocale";
import { usePostShareStats } from "@/hooks/usePostShareStats";
import type { AnyPostFragment } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { RepostMenuProps } from "./RepostMenu";

const repostMenuLoader = createMenuLoader<RepostMenuProps>(
  () => import("./RepostMenu")
);

interface ShareMenuProps {
  chrome?: PostActionChrome;
  post: AnyPostFragment;
  showCount: boolean;
}

const ShareMenu = ({ chrome = "default", post, showCount }: ShareMenuProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const {
    buttonProps,
    Menu: RepostMenu,
    open,
    preload
  } = useLazyMenu(repostMenuLoader);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const targetPost = isRepost(post) ? post?.repostOf : post;
  const { shares, sharesPending } = usePostShareStats(targetPost);
  const hasReposted =
    targetPost.operations?.hasReposted.optimistic ||
    targetPost.operations?.hasReposted.onChain;
  const hasQuoted =
    targetPost.operations?.hasQuoted.optimistic ||
    targetPost.operations?.hasQuoted.onChain;
  const hasShared = hasReposted || hasQuoted;

  const canRepost = isPostInteractionValidationPermitted(
    targetPost,
    targetPost.operations?.canRepost
  );
  const canQuote = isPostInteractionValidationPermitted(
    targetPost,
    targetPost.operations?.canQuote
  );
  const canShare = canRepost || canQuote;
  // A guest has no repost permissions yet, but the button is an invitation
  // like Like and Comment, not a dead control: it opens sign-in.
  const isGuest = !currentAccount;
  const looksActive = canShare || isGuest;

  const iconClassName = resolvePostActionIconClassName(chrome, showCount);
  const wrapperClassName = isPostActionChipChrome(chrome)
    ? "flex h-full w-full"
    : "relative";
  const visibleShareCount = sharesPending ? 0 : sanitizePostStatCount(shares);

  const glyphRef = useActivateMotion<HTMLSpanElement>(
    Boolean(hasShared),
    "spin"
  );

  const shareGlyph = (
    <span
      className={cn(
        getPostActionChipGlyphFrameClassName(chrome, "repost"),
        !looksActive && "opacity-50"
      )}
      ref={glyphRef}
    >
      {isSubmitting ? (
        <Spinner className="text-current" size="xs" />
      ) : (
        <RepostIcon aria-hidden className={iconClassName} />
      )}
    </span>
  );

  const shareButtonClassName = getPostActionChipPillClassName(
    chrome,
    !showCount && visibleShareCount > 0
  );

  return (
    <PostActionControl
      chrome={chrome}
      className={
        looksActive
          ? getPostActionChromeToneClassName(chrome, "repost", hasShared)
          : chrome === "reels"
            ? "text-white"
            : "text-text-secondary"
      }
      count={visibleShareCount}
      countClassName={hasShared ? postActionActiveCountClassName : undefined}
      showInlineCount={!showCount}
    >
      {(countNode) =>
        isGuest ? (
          <button
            aria-label={t("post.actions.repost")}
            className={shareButtonClassName}
            onClick={(event) => {
              stopEventPropagation(event);
              openLoginModal(buildPostAuthIntent(targetPost, "repost"));
            }}
            type="button"
          >
            {shareGlyph}
            {countNode}
          </button>
        ) : canShare ? (
          RepostMenu ? (
            <RepostMenu
              autoOpen
              buttonClassName={shareButtonClassName}
              canQuote={canQuote}
              canRepost={canRepost}
              chrome={chrome}
              hasReposted={Boolean(hasReposted)}
              isSubmitting={isSubmitting}
              post={post}
              setIsSubmitting={setIsSubmitting}
              targetPost={targetPost}
              wrapperClassName={wrapperClassName}
            >
              {shareGlyph}
              {countNode}
            </RepostMenu>
          ) : (
            <div className={wrapperClassName}>
              <button
                {...buttonProps}
                aria-label={t("post.actions.repost")}
                className={shareButtonClassName}
                onClick={(event) => {
                  stopEventPropagation(event);
                  open();
                }}
                onPointerDown={preload}
                type="button"
              >
                {shareGlyph}
                {countNode}
              </button>
            </div>
          )
        ) : (
          <Tooltip content={t("post.actions.repost")} placement="top" withDelay>
            <span className="inline-flex h-full w-full">
              <button
                aria-disabled="true"
                aria-label={t("post.actions.repost")}
                className={cn(shareButtonClassName, "cursor-not-allowed")}
                disabled
                onClick={stopEventPropagation}
                type="button"
              >
                {shareGlyph}
                {countNode}
              </button>
            </span>
          </Tooltip>
        )
      }
    </PostActionControl>
  );
};

export default ShareMenu;
