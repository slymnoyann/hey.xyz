import { AvatarImage } from "@/components/Shared/UI/Image";
import { FEED_POST_FRAME_PADDING_CLASS } from "@/data/constants";
import cn from "@/helpers/cn";
import getAvatar from "@/helpers/getAvatar";
import { isPostInteractionValidationPermitted } from "@/helpers/isPostInteractionValidationPermitted";
import { useLocale } from "@/hooks/useLocale";
import type { PostFragment } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface MemberReplyPromptProps {
  /** Missing while the page is still on its way: the row only holds its place. */
  onReply?: () => void;
  post: PostFragment;
}

/**
 * The reply row a member sees under the post. Photo and text stand in the same
 * two columns as the post above and the replies below.
 */
const MemberReplyPrompt = ({ onReply, post }: MemberReplyPromptProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();

  if (
    !currentAccount ||
    post.isDeleted ||
    !isPostInteractionValidationPermitted(post, post.operations?.canComment)
  ) {
    return null;
  }

  return (
    <>
      <div className="divider" />
      <button
        className={cn(
          "group flex w-full items-center gap-x-3 py-3 text-left transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover",
          FEED_POST_FRAME_PADDING_CLASS
        )}
        data-prefetch-composer=""
        onClick={onReply}
        type="button"
      >
        <AvatarImage
          alt={t("shared.avatarAlt")}
          className="size-9 shrink-0 rounded-avatar border border-border-default bg-surface-inset md:size-11"
          height={44}
          src={getAvatar(currentAccount)}
          width={44}
        />
        <span className="min-w-0 flex-1 truncate text-base text-text-secondary transition-colors duration-150 ease-standard group-hover:text-text-primary">
          {t("home.composer.replyPlaceholder")}
        </span>
        <span className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-full border border-border-default bg-surface-inset px-4 font-semibold text-sm text-text-secondary transition-colors duration-150 ease-standard group-hover:border-border-strong group-hover:text-text-primary">
          {t("home.composer.reply")}
        </span>
      </button>
    </>
  );
};

export default MemberReplyPrompt;
