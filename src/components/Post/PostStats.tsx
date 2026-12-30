import { lazy, memo, Suspense, useCallback, useState } from "react";
import { Link } from "react-router";
import AuthorSocialPaymentEarnings from "@/components/Post/AuthorSocialPaymentEarnings";
import DialogPresence from "@/components/Shared/UI/DialogPresence";
import Modal from "@/components/Shared/UI/Modal";
import { hapticSelection } from "@/helpers/haptics";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { optionalImport } from "@/helpers/lazyWithRetry";
import { formatPostActionDisplayCountFull } from "@/helpers/postActionCountCap";
import {
  getPostStatCountedLabel,
  type PostStatCountedKind
} from "@/helpers/postStatCountedLabel";
import {
  reconcileBookmarkCountWithStatus,
  sanitizePostStatCount
} from "@/helpers/sanitizePostStatCount";
import { useHeyVisiblePostStatCounts } from "@/hooks/useHeyVisiblePostStatCounts";
import { useLivePostActionState } from "@/hooks/useLivePostActionState";
import { useLocale } from "@/hooks/useLocale";
import type { Locale } from "@/i18n/types";
import type { PostFragment } from "@/indexer/generated";

const Likes = lazy(() =>
  optionalImport(() => import("@/components/Shared/Modal/Likes"))
);
const Reposts = lazy(() =>
  optionalImport(() => import("@/components/Shared/Modal/Reposts"))
);
const PostExecutors = lazy(() =>
  optionalImport(() => import("@/components/Shared/Modal/PostExecutors"))
);

/**
 * Detail-page stats are inline text actions. 32px is the documented floor for
 * them (docs/design.md, Hit areas) and the dense step below the original 36px,
 * so ten stats can share one row without growing the line box. The margin takes
 * back the whole padding: a stat that starts the second line stands exactly
 * under the date.
 */
const postStatInteractiveClassName =
  "-mx-1.5 inline-flex min-h-8 shrink-0 items-center whitespace-nowrap rounded-control px-1.5 outline-none transition-colors hover:bg-surface-hover focus-visible:bg-surface-hover";

const postStatValueClassName =
  "text-xs text-text-primary tabular-nums leading-none";

const postStatLabelClassName = "text-xs text-text-secondary leading-none";

/**
 * Bookmarks have no destination, but they still take the interactive
 * frame so every stat shares one height and padding when the row wraps.
 */
const postStatPlainClassName =
  "-mx-1.5 inline-flex min-h-8 shrink-0 items-center whitespace-nowrap rounded-control px-1.5";

/** Counted only up to 1000, so they read "+1k" here and in the action row. */
const CAPPED_KINDS = new Set<PostStatCountedKind>(["like", "quote", "repost"]);

interface PostStatNumberProps {
  kind: PostStatCountedKind;
  locale: Locale;
  value: number;
}

const PostStatNumber = ({ kind, locale, value }: PostStatNumberProps) => {
  const displayValue =
    value >= 1000 && !CAPPED_KINDS.has(kind)
      ? formatLocaleNumber(
          value,
          { maximumFractionDigits: 1, notation: "compact" },
          locale
        )
      : formatPostActionDisplayCountFull(value);

  return (
    <span className="inline-flex shrink-0 items-center gap-x-1 whitespace-nowrap">
      <span className={postStatValueClassName} title={String(value)}>
        {displayValue}
      </span>
      <span className={postStatLabelClassName}>
        {getPostStatCountedLabel(locale, kind, value)}
      </span>
    </span>
  );
};

type PostExecutorsType = "Tippers" | "Collectors";

/**
 * Reposts and likes open the lists of people and carry the same count as the
 * action row below. Comments and views are left to that row.
 */
interface PostStatsProps {
  post: PostFragment;
  showEarnings?: boolean;
  showEarningsZeroBalance?: boolean;
}

const PostStats = ({
  post,
  showEarnings = false,
  showEarningsZeroBalance = false
}: PostStatsProps) => {
  const { locale, t } = useLocale();
  const livePost = useLivePostActionState(post);
  const { quotes, reposts, tips, upvotes } =
    useHeyVisiblePostStatCounts(livePost);
  const [showLikesModal, setShowLikesModal] = useState(false);
  const [showRepostsModal, setShowRepostsModal] = useState(false);
  const [showPostExecutorsModal, setShowPostExecutorsModal] =
    useState<PostExecutorsType | null>(null);

  const handleOpenRepostsModal = useCallback(() => {
    hapticSelection();
    setShowRepostsModal(true);
  }, []);

  const handleOpenLikesModal = useCallback(() => {
    hapticSelection();
    setShowLikesModal(true);
  }, []);

  const handleOpenTippersModal = useCallback(() => {
    hapticSelection();
    setShowPostExecutorsModal("Tippers");
  }, []);

  const handleOpenCollectorsModal = useCallback(() => {
    hapticSelection();
    setShowPostExecutorsModal("Collectors");
  }, []);

  const handleCloseLikesModal = useCallback(() => {
    setShowLikesModal(false);
  }, []);

  const handleCloseRepostsModal = useCallback(() => {
    setShowRepostsModal(false);
  }, []);

  const handleClosePostExecutorsModal = useCallback(() => {
    setShowPostExecutorsModal(null);
  }, []);

  const bookmarks = reconcileBookmarkCountWithStatus(
    livePost.stats?.bookmarks,
    Boolean(livePost.operations?.hasBookmarked)
  );
  const collects = sanitizePostStatCount(livePost.stats?.collects);

  return (
    <>
      {reposts > 0 ? (
        <button
          className={postStatInteractiveClassName}
          onClick={handleOpenRepostsModal}
          type="button"
        >
          <PostStatNumber kind="repost" locale={locale} value={reposts} />
        </button>
      ) : null}
      {quotes > 0 ? (
        <Link
          className={postStatInteractiveClassName}
          to={`/posts/${post.slug}/quotes`}
        >
          <PostStatNumber kind="quote" locale={locale} value={quotes} />
        </Link>
      ) : null}
      {upvotes > 0 ? (
        <button
          className={postStatInteractiveClassName}
          onClick={handleOpenLikesModal}
          type="button"
        >
          <PostStatNumber kind="like" locale={locale} value={upvotes} />
        </button>
      ) : null}
      {tips > 0 ? (
        <button
          className={postStatInteractiveClassName}
          onClick={handleOpenTippersModal}
          type="button"
        >
          <PostStatNumber kind="tip" locale={locale} value={tips} />
        </button>
      ) : null}
      {collects > 0 ? (
        <button
          className={postStatInteractiveClassName}
          onClick={handleOpenCollectorsModal}
          type="button"
        >
          <PostStatNumber kind="collect" locale={locale} value={collects} />
        </button>
      ) : null}
      {bookmarks > 0 ? (
        <span className={postStatPlainClassName}>
          <PostStatNumber kind="bookmark" locale={locale} value={bookmarks} />
        </span>
      ) : null}
      {showEarnings ? (
        <AuthorSocialPaymentEarnings
          className="whitespace-nowrap"
          post={post}
          showZeroBalance={showEarningsZeroBalance}
          variant="stat"
        />
      ) : null}
      <DialogPresence>
        {showLikesModal ? (
          <Modal
            onClose={handleCloseLikesModal}
            show
            title={t("post.stats.likesTitle")}
          >
            <Suspense fallback={null}>
              <Likes postId={post.id} />
            </Suspense>
          </Modal>
        ) : null}
      </DialogPresence>
      <DialogPresence>
        {showRepostsModal ? (
          <Modal
            onClose={handleCloseRepostsModal}
            show
            title={t("post.stats.repostsTitle")}
          >
            <Suspense fallback={null}>
              <Reposts postId={post.id} />
            </Suspense>
          </Modal>
        ) : null}
      </DialogPresence>
      <DialogPresence>
        {showPostExecutorsModal ? (
          <Modal
            onClose={handleClosePostExecutorsModal}
            show
            title={
              showPostExecutorsModal === "Tippers"
                ? t("post.stats.tippersTitle")
                : t("post.stats.collectorsTitle")
            }
          >
            <Suspense fallback={null}>
              <PostExecutors
                filter={
                  showPostExecutorsModal === "Tippers"
                    ? { tipping: true }
                    : { simpleCollect: true }
                }
                postId={post.id}
              />
            </Suspense>
          </Modal>
        ) : null}
      </DialogPresence>
    </>
  );
};

export default memo(PostStats);
