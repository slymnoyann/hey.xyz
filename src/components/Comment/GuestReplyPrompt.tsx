import { ChatBubbleLeftIcon } from "@heroicons/react/24/outline";
import { FEED_POST_FRAME_PADDING_CLASS } from "@/data/constants";
import { buildPostAuthIntent } from "@/helpers/buildGuestAuthIntent";
import cn from "@/helpers/cn";
import { openLoginModal } from "@/helpers/openLoginModal";
import { useLocale } from "@/hooks/useLocale";
import type { PostFragment } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface GuestReplyPromptProps {
  post: PostFragment;
}

/**
 * The reply row a guest sees under the post.
 *
 * The comment thread used to begin under the post with nothing to reply with,
 * so the page looked broken rather than gated. This row states the requirement
 * once, and opens the sign-in dialog already telling the reader it is about
 * replying to *this* post.
 */
const GuestReplyPrompt = ({ post }: GuestReplyPromptProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();

  if (currentAccount) {
    return null;
  }

  return (
    <div className="bg-surface-raised md:border-border-subtle md:border-t">
      <button
        className={cn(
          "group flex min-h-14 w-full items-center justify-between gap-3 py-3 text-left text-sm text-text-secondary transition-colors duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary focus-visible:bg-surface-hover focus-visible:text-text-primary",
          FEED_POST_FRAME_PADDING_CLASS
        )}
        onClick={() => openLoginModal(buildPostAuthIntent(post, "comment"))}
        type="button"
      >
        <span className="flex min-w-0 items-center gap-3">
          {/* As wide as the photos above and below: the text starts where
              every post's text starts. */}
          <span className="flex w-9 shrink-0 justify-center md:w-11">
            <ChatBubbleLeftIcon
              aria-hidden
              className="size-icon-lg text-text-tertiary transition-colors duration-150 ease-standard group-hover:text-text-secondary"
            />
          </span>
          <span className="truncate">{t("guest.replyPrompt")}</span>
        </span>
        <span className="shrink-0 rounded-full border border-border-default bg-surface-canvas px-3.5 py-1.5 font-semibold text-text-primary text-xs transition-colors duration-150 ease-standard group-hover:border-border-strong group-hover:bg-surface-raised dark:border-border-strong dark:bg-surface-inset">
          {t("navbar.login")}
        </span>
      </button>
    </div>
  );
};

export default GuestReplyPrompt;
