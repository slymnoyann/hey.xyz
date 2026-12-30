import { XMarkIcon } from "@heroicons/react/24/outline";
import { memo } from "react";
import ContentWarningGate from "@/components/Shared/Post/ContentWarningGate";
import PostWarning from "@/components/Shared/Post/PostWarning";
import PostWrapper from "@/components/Shared/Post/PostWrapper";
import cn from "@/helpers/cn";
import { ICON_MUTED_HOVER_CLASS } from "@/helpers/designSystem";
import {
  getBlockedByMeMessage,
  getBlockedMeMessage
} from "@/helpers/getBlockedMessage";
import type { FeedMediaFrameDensity } from "@/helpers/resolveFeedMediaFrame";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import type {
  AnyPostFragment,
  PostFragment,
  QuoteEmbedPostFragment
} from "@/indexer/generated";
import HiddenPost from "./HiddenPost";
import PostAvatar from "./PostAvatar";
import PostBody from "./PostBody";
import PostHeader from "./PostHeader";
import QuoteAsideThumb, {
  QuoteLinkChip,
  useQuoteAsideMedia
} from "./QuoteAsideThumb";

interface QuotedPostProps {
  mediaDensity?: FeedMediaFrameDensity;
  onRemove?: () => void;
  post: PostFragment | QuoteEmbedPostFragment;
  variant?: "composer" | "default";
}

const QuotedPost = ({
  mediaDensity = "quoted",
  onRemove,
  post,
  variant = "default"
}: QuotedPostProps) => {
  const { t } = useLocale();
  const asideMedia = useQuoteAsideMedia(post as unknown as AnyPostFragment);

  if (!post?.author) {
    return null;
  }

  const isBlockededByMe = post.author.operations?.isBlockedByMe;
  const hasBlockedMe = post.author.operations?.hasBlockedMe;

  const anyPost = post as unknown as AnyPostFragment;

  if (hasBlockedMe) {
    return <PostWarning message={getBlockedMeMessage(anyPost.author, t)} />;
  }

  if (isBlockededByMe) {
    return <PostWarning message={getBlockedByMeMessage(anyPost.author, t)} />;
  }

  const removeButton = onRemove ? (
    <button
      aria-label={t("post.quote.removeAria")}
      className={cn(
        "absolute top-1.5 right-1.5 z-chrome inline-flex size-11 items-center justify-center rounded-full",
        "bg-surface-inset text-text-primary shadow-none ring-1 ring-border-default",
        "outline-none active:scale-95",
        ICON_MUTED_HOVER_CLASS
      )}
      onClick={(event) => {
        event.preventDefault();
        stopEventPropagation(event);
        onRemove();
      }}
      onPointerDown={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      type="button"
    >
      <XMarkIcon
        aria-hidden
        className="pointer-events-none size-icon-lg stroke-[2.25]"
      />
    </button>
  ) : null;

  const header = (
    <div className={cn("flex items-start gap-x-2", onRemove && "pr-10")}>
      <PostAvatar post={anyPost} quoted />
      <div className="min-w-0 flex-1">
        <PostHeader post={anyPost} quoted />
      </div>
    </div>
  );

  const body = post.isDeleted ? (
    <HiddenPost type={post.__typename} />
  ) : (
    <ContentWarningGate post={anyPost}>
      <PostBody
        contentClassName={variant === "composer" ? "line-clamp-2" : ""}
        hideAttachments={Boolean(asideMedia)}
        mediaDensity={mediaDensity}
        post={anyPost}
        quoted
        showMore={!asideMedia}
        translateControlVariant="compact"
        translateImmediate
        variant={variant}
      />
    </ContentWarningGate>
  );
  const quoteBody =
    asideMedia?.kind === "link" ? (
      <>
        {body}
        <QuoteLinkChip media={asideMedia} />
      </>
    ) : asideMedia ? (
      <div className="mt-2 flex items-start gap-3">
        <QuoteAsideThumb media={asideMedia} />
        <div className="min-w-0 flex-1">{body}</div>
      </div>
    ) : (
      body
    );

  // Composer: plain shell so PostWrapper navigation cannot steal composer clicks.
  if (variant === "composer") {
    return (
      <div className="relative overflow-visible p-4 pt-3 first:rounded-t-card last:rounded-b-card">
        {removeButton}
        {header}
        {quoteBody}
      </div>
    );
  }

  return (
    <PostWrapper
      className="group/quote relative p-4 first:rounded-t-card last:rounded-b-card"
      post={anyPost}
      shareViewTransition={false}
    >
      {removeButton}
      {header}
      {quoteBody}
    </PostWrapper>
  );
};

export default memo(QuotedPost);
