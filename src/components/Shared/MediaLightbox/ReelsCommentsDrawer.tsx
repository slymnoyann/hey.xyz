import { ChatBubbleLeftIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { memo, useState } from "react";
import { Link } from "react-router";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import Markup from "@/components/Shared/Markup";
import { AvatarImage } from "@/components/Shared/UI/Image";
import Spinner from "@/components/Shared/UI/Spinner";
import { TRANSFORMS } from "@/data/constants";
import { buildPostAuthIntent } from "@/helpers/buildGuestAuthIntent";
import cn from "@/helpers/cn";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import getPostData from "@/helpers/getPostData";
import { hapticPress, hapticSelection } from "@/helpers/haptics";
import { openLoginModal } from "@/helpers/openLoginModal";
import { isRepost } from "@/helpers/postHelpers";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import useRelativeTimeLabel from "@/hooks/useRelativeTimeLabel";
import { useVisiblePostComments } from "@/hooks/useVisiblePostComments";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import { usePostStore } from "@/store/non-persisted/post/usePostStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface ReelsCommentsDrawerProps {
  onClose: () => void;
  onCloseAndNavigate: () => void;
  post: PostFragment;
}

const CommentSkeletonRows = () => (
  <div className="space-y-4 p-4">
    {[0, 1, 2, 3].map((index) => (
      <div className="flex items-start gap-2.5" key={index}>
        <div className="size-8 shrink-0 animate-pulse rounded-full bg-surface-hover" />
        <div className="min-w-0 flex-1 space-y-2 pt-0.5">
          <div className="flex items-center gap-2">
            <div className="h-3 w-24 animate-pulse rounded bg-surface-hover" />
            <div className="h-2.5 w-10 animate-pulse rounded bg-surface-inset" />
          </div>
          <div className="h-3 w-11/12 animate-pulse rounded bg-surface-hover" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-surface-inset" />
        </div>
      </div>
    ))}
  </div>
);

const ReelsCommentRow = ({
  comment,
  onCloseAndNavigate
}: {
  comment: AnyPostFragment;
  onCloseAndNavigate: () => void;
}) => {
  const { locale } = useLocale();
  const target = isRepost(comment) ? comment.repostOf : comment;
  const relativeTime = useRelativeTimeLabel(
    target?.timestamp ? new Date(target.timestamp) : null,
    locale
  );

  if (!target) {
    return null;
  }

  const { name, username, link } = getAccount(target.author);
  const content = getPostData(target.metadata)?.content ?? "";
  const postPath = `/posts/${target.slug}`;

  return (
    <article className="flex items-start gap-2.5 px-4 py-3 transition-colors hover:bg-white/[0.03]">
      <Link
        aria-label={name}
        className="shrink-0"
        onClick={onCloseAndNavigate}
        to={link}
      >
        <AvatarImage
          className="size-8 rounded-avatar ring-1 ring-white/15"
          src={getAvatar(target.author, TRANSFORMS.AVATAR_SMALL)}
        />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-xs">
          <Link
            className="min-w-0 truncate text-white hover:underline"
            onClick={onCloseAndNavigate}
            to={link}
          >
            <AccountNameWithPremiumBadge
              address={target.author.address}
              name={name}
              nameClassName="text-white"
            />
          </Link>
          <span className="truncate text-white/55">@{username}</span>
          {relativeTime ? (
            <>
              <span aria-hidden className="text-white/35">
                ·
              </span>
              <Link
                className="shrink-0 text-white/55 transition-colors duration-150 ease-standard hover:text-white/80"
                onClick={onCloseAndNavigate}
                to={postPath}
              >
                {relativeTime}
              </Link>
            </>
          ) : null}
        </div>
        {content ? (
          <div className="mt-1 break-words text-sm text-white/90 leading-snug">
            <Markup
              className="markup linkify break-words text-sm text-white/90 [&_a:hover]:underline [&_a]:text-brand-400"
              interactiveLinks
              mentions={target.mentions}
            >
              {content}
            </Markup>
          </div>
        ) : null}
      </div>
    </article>
  );
};

const ReelsCommentsDrawer = ({
  onClose,
  onCloseAndNavigate,
  post
}: ReelsCommentsDrawerProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { openCommentModal } = useNewPostModalStore();
  const { setQuotedPost } = usePostStore();
  const [loadingMore, setLoadingMore] = useState(false);

  const {
    feeVisibleRelevantComments,
    handleRelevantEndReached,
    relevantCommentsLoading,
    relevantError,
    relevantHasMore
  } = useVisiblePostComments(post.id, {
    enabled: true,
    threadRootPost: post
  });

  const totalCount = Math.max(
    post.stats?.comments ?? 0,
    feeVisibleRelevantComments.length
  );

  const handleLoadMore = async () => {
    if (loadingMore || !relevantHasMore) {
      return;
    }

    setLoadingMore(true);
    try {
      await handleRelevantEndReached();
    } finally {
      setLoadingMore(false);
    }
  };

  const handleReplyClick = () => {
    if (!currentAccount) {
      openLoginModal(buildPostAuthIntent(post, "comment"));
      return;
    }

    hapticPress();
    setQuotedPost(undefined);
    openCommentModal(post);
  };

  return (
    <>
      <div
        aria-hidden
        className="fixed inset-0 z-chrome bg-black/50 backdrop-blur-xs md:hidden"
        onClick={(event) => {
          stopEventPropagation(event);
          hapticSelection();
          onClose();
        }}
      />

      <aside
        aria-label={t("common.reels.commentsTitle")}
        className={cn(
          "dark fixed inset-x-0 bottom-0 z-chrome flex max-h-[75dvh] w-full flex-col overflow-hidden rounded-t-panel border-border-default border-t bg-surface-raised text-text-primary shadow-[0_-16px_48px_rgba(0,0,0,0.65)]",
          "md:static md:h-full md:max-h-full md:w-[22rem] md:shrink-0 md:rounded-control md:border md:border-border-default md:shadow-[0_24px_64px_rgba(0,0,0,0.55)] lg:w-[24rem]"
        )}
        onClick={stopEventPropagation}
      >
        <div className="flex justify-center pt-2 pb-1 md:hidden">
          <span aria-hidden className="h-1 w-10 rounded-full bg-white/20" />
        </div>

        <header className="flex shrink-0 items-center justify-between border-border-default border-b px-4 py-3">
          <div className="flex items-center gap-2">
            <h2 className="font-semibold text-base text-white">
              {t("common.reels.commentsTitle")}
            </h2>
            {totalCount > 0 ? (
              <span className="rounded-full bg-white/10 px-2 py-0.5 font-medium text-white/80 text-xs tabular-nums">
                {totalCount}
              </span>
            ) : null}
          </div>
          <button
            aria-label={t("common.accessibility.close")}
            className="inline-flex size-8 items-center justify-center rounded-full text-white/75 transition-colors duration-150 ease-standard hover:bg-white/10 hover:text-white"
            onClick={() => {
              hapticSelection();
              onClose();
            }}
            type="button"
          >
            <XMarkIcon aria-hidden className="size-icon-lg" />
          </button>
        </header>

        <div className="min-h-0 flex-1 divide-y divide-border-subtle overflow-y-auto overscroll-contain">
          {relevantCommentsLoading &&
          feeVisibleRelevantComments.length === 0 ? (
            <CommentSkeletonRows />
          ) : relevantError ? (
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center text-white/70">
              <ChatBubbleLeftIcon
                aria-hidden
                className="size-icon-3xl text-white/40"
              />
              <p className="text-sm">{t("comment.failedToLoad")}</p>
            </div>
          ) : feeVisibleRelevantComments.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center text-white/65">
              <ChatBubbleLeftIcon
                aria-hidden
                className="size-icon-3xl text-white/35"
              />
              <p className="text-sm">{t("comment.empty")}</p>
            </div>
          ) : (
            <>
              {feeVisibleRelevantComments.map((comment) => (
                <ReelsCommentRow
                  comment={comment}
                  key={comment.id}
                  onCloseAndNavigate={onCloseAndNavigate}
                />
              ))}

              {relevantHasMore ? (
                <div className="flex justify-center p-3">
                  <button
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-4 font-medium text-white/90 text-xs transition-colors duration-150 ease-standard hover:bg-white/20 disabled:opacity-50"
                    disabled={loadingMore}
                    onClick={() => void handleLoadMore()}
                    type="button"
                  >
                    {loadingMore ? <Spinner size="xs" /> : null}
                    <span>{t("common.reels.loadMoreComments")}</span>
                  </button>
                </div>
              ) : null}
            </>
          )}
        </div>

        <footer className="shrink-0 border-border-default border-t bg-surface-chrome px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom,0px))]">
          <button
            className="flex h-10 w-full items-center gap-2.5 rounded-full bg-surface-inset px-3.5 text-left text-sm text-text-secondary ring-1 ring-border-default transition-colors duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary"
            onClick={handleReplyClick}
            type="button"
          >
            {currentAccount ? (
              <AvatarImage
                className="size-6 shrink-0 rounded-avatar ring-1 ring-white/20"
                src={getAvatar(currentAccount, TRANSFORMS.AVATAR_SMALL)}
              />
            ) : (
              <ChatBubbleLeftIcon
                aria-hidden
                className="size-icon-sm shrink-0 text-white/60"
              />
            )}
            <span className="truncate">{t("common.reels.writeReply")}</span>
          </button>
        </footer>
      </aside>
    </>
  );
};

export default memo(ReelsCommentsDrawer);
