import { memo, type ReactNode } from "react";
import HiddenPost from "@/components/Post/HiddenPost";
import PostAvatar from "@/components/Post/PostAvatar";
import PostBody from "@/components/Post/PostBody";
import PostHeader from "@/components/Post/PostHeader";
import ContentWarningGate from "@/components/Shared/Post/ContentWarningGate";
import { AvatarImage } from "@/components/Shared/UI/Image";
import cn from "@/helpers/cn";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import {
  getBlockedByMeMessage,
  getBlockedMeMessage
} from "@/helpers/getBlockedMessage";
import { isRepost } from "@/helpers/postHelpers";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import type { AnyPostFragment } from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const THREAD_LINE_CLASS = "w-px bg-border-default";

interface ComposerReplyThreadProps {
  children: ReactNode;
  post: AnyPostFragment;
}

const ComposerReplyThread = ({ children, post }: ComposerReplyThreadProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const targetPost = isRepost(post) ? post.repostOf : post;

  if (!targetPost?.author) {
    return children;
  }

  const isBlockedByMe = Boolean(targetPost.author.operations?.isBlockedByMe);
  const hasBlockedMe = Boolean(targetPost.author.operations?.hasBlockedMe);
  const { username } = getAccount(targetPost.author);
  const replyLabel = formatTranslation(t("comment.replyingToUser"), {
    username: `@${username}`
  });

  const parentBody = targetPost.isDeleted ? (
    <HiddenPost type={targetPost.__typename} />
  ) : hasBlockedMe ? (
    <p className="mt-1 text-sm text-text-secondary">
      {getBlockedMeMessage(targetPost.author, t)}
    </p>
  ) : isBlockedByMe ? (
    <p className="mt-1 text-sm text-text-secondary">
      {getBlockedByMeMessage(targetPost.author, t)}
    </p>
  ) : (
    <ContentWarningGate post={targetPost}>
      <PostBody
        hideAttachments
        post={targetPost}
        quoted
        showMore
        translateControlVariant="compact"
        translateImmediate
        variant="composer"
      />
    </ContentWarningGate>
  );

  return (
    <div className="grid grid-cols-[2.75rem_minmax(0,1fr)] items-stretch gap-x-3 px-4 pt-3 sm:px-5">
      <div className="flex flex-col items-center">
        <PostAvatar post={targetPost} />
        <div
          aria-hidden
          className={cn("mt-1 min-h-3 flex-1", THREAD_LINE_CLASS)}
        />
      </div>
      <div className="min-w-0 pb-3">
        <PostHeader post={targetPost} quoted />
        {parentBody}
        <p className="mt-1.5 text-sm text-text-secondary">{replyLabel}</p>
      </div>
      <AvatarImage
        alt={t("shared.avatarAlt")}
        className="size-11 shrink-0 self-start rounded-avatar border border-border-default bg-surface-inset"
        height={44}
        src={getAvatar(currentAccount)}
        width={44}
      />
      <div className="min-w-0">{children}</div>
    </div>
  );
};

export default memo(ComposerReplyThread);
