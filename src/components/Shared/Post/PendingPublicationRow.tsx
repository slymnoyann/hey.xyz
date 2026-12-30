import { memo } from "react";
import QuotedPost from "@/components/Post/QuotedPost";
import SinglePost from "@/components/Post/SinglePost";
import PostContextRow from "@/components/Post/Type/PostContextRow";
import Reposted from "@/components/Post/Type/Reposted";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import { AvatarImage } from "@/components/Shared/UI/Image";
import Spinner from "@/components/Shared/UI/Spinner";
import {
  FEED_POST_FRAME_PADDING_CLASS,
  FEED_POST_INNER_CONTENT_FRAME_CLASS
} from "@/data/constants";
import cn from "@/helpers/cn";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import { markdownToReadableText } from "@/helpers/markdownToPlainText";
import { THREAD_FEED_GRID_CLASS } from "@/helpers/threadFeedGridClass";
import { useLocale } from "@/hooks/useLocale";
import type { PendingPublication } from "@/store/non-persisted/post/usePendingPublicationsStore";

const ROW_FRAME_CLASS = cn(
  FEED_POST_FRAME_PADDING_CLASS,
  "w-full min-w-0 border-border-subtle border-b"
);

interface PendingPublicationRowProps {
  entry: PendingPublication;
  variant: "comment" | "feed";
}

const PendingImages = ({
  attachments
}: {
  attachments: PendingPublication["attachments"];
}) => {
  const images = attachments.filter(
    (attachment) => attachment.type === "Image"
  );

  if (images.length === 0) {
    return null;
  }

  return (
    <div
      className={cn(
        "mt-2 grid gap-1 overflow-hidden rounded-card border border-border-subtle",
        images.length > 1 ? "grid-cols-2" : "grid-cols-1"
      )}
    >
      {images.slice(0, 4).map((image) => (
        <img
          alt=""
          className="max-h-96 w-full bg-surface-inset object-cover"
          key={image.previewUri}
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
          src={image.previewUri}
        />
      ))}
    </div>
  );
};

/** Composer content on screen right away; replaced by the indexed post. */
const PendingDraftRow = ({
  entry,
  variant
}: {
  entry: PendingPublication;
  variant: PendingPublicationRowProps["variant"];
}) => {
  const { t } = useLocale();
  const { name, username } = getAccount(entry.author);
  const sendingLabel = t("post.publish.pendingSending");

  return (
    <article
      aria-busy="true"
      className={cn(ROW_FRAME_CLASS, "pb-3")}
      data-pending-publication={entry.localId}
    >
      <div
        className={cn(
          "flex items-start gap-x-3",
          FEED_POST_INNER_CONTENT_FRAME_CLASS
        )}
      >
        <span className="relative inline-flex size-9 shrink-0 overflow-hidden rounded-avatar bg-surface-inset md:size-11">
          <AvatarImage
            alt=""
            className="absolute inset-0 size-full rounded-avatar border border-border-default bg-surface-inset"
            height={44}
            src={getAvatar(entry.author)}
            width={44}
          />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-nowrap items-center gap-x-1.5">
            <AccountNameWithPremiumBadge
              address={entry.author.address}
              className="min-w-0 shrink text-sm sm:text-base"
              name={name}
            />
            <span className="min-w-0 max-w-[40%] shrink-0 truncate text-sm text-text-secondary">
              {username}
            </span>
            <span
              aria-live="polite"
              className="flex shrink-0 items-center gap-x-1.5 whitespace-nowrap text-sm text-text-secondary"
            >
              <span aria-hidden>·</span>
              <Spinner size="xs" />
              <span>{sendingLabel}</span>
            </span>
          </div>
          {entry.content ? (
            <p className="mt-1 whitespace-pre-wrap break-words text-text-primary">
              {markdownToReadableText(entry.content)}
            </p>
          ) : null}
          <PendingImages attachments={entry.attachments} />
          {entry.quotedPost && variant === "feed" ? (
            <div className="mt-2">
              <QuotedPost post={entry.quotedPost} />
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
};

const PendingPublicationRow = ({
  entry,
  variant
}: PendingPublicationRowProps) => {
  let row: React.ReactNode;

  if (entry.kind === "repost" && entry.repostOf) {
    row = (
      <div data-pending-publication={entry.localId}>
        <PostContextRow
          className={cn(FEED_POST_FRAME_PADDING_CLASS, "pt-2")}
          leading={<Reposted account={entry.author} />}
        />
        <SinglePost post={entry.repostOf} showType={false} />
      </div>
    );
  } else if (entry.indexedPost) {
    row = (
      <SinglePost post={entry.indexedPost} showType={variant !== "comment"} />
    );
  } else {
    row = <PendingDraftRow entry={entry} variant={variant} />;
  }

  return variant === "comment" ? (
    <div className={THREAD_FEED_GRID_CLASS}>{row}</div>
  ) : (
    row
  );
};

export default memo(PendingPublicationRow);
