import {
  Fragment,
  lazy,
  memo,
  type ReactNode,
  Suspense,
  useCallback,
  useMemo,
  useState
} from "react";
import PostActionsIconShell from "@/components/Post/Actions/PostActionsIconShell";
import MutedWordPostHider from "@/components/Shared/Post/MutedWordPostHider";
import PostWarning from "@/components/Shared/Post/PostWarning";
import DialogPresence from "@/components/Shared/UI/DialogPresence";
import Modal from "@/components/Shared/UI/Modal";
import { PostEarningsThreadProvider } from "@/context/PostEarningsThreadContext";
import { PostExclusiveReactionProvider } from "@/context/PostExclusiveReactionContext";
import { DETAIL_POST_ACTIONS_CLASS } from "@/data/constants";
import buildCommentAncestorChainTopToBottom from "@/helpers/buildCommentAncestorChain";
import cn from "@/helpers/cn";
import formatLocalizedDateTime from "@/helpers/datetime/formatLocalizedDateTime";
import { firstScreenModule } from "@/helpers/firstScreenModules";
import {
  getBlockedByMeMessage,
  getBlockedMeMessage
} from "@/helpers/getBlockedMessage";
import { hapticSelection } from "@/helpers/haptics";
import { optionalImport } from "@/helpers/lazyWithRetry";
import { getMutedWordFeedMatch } from "@/helpers/mutedWords/isMutedWordFeedPost";
import type { MutedWord } from "@/helpers/mutedWords/types";
import { isRepost } from "@/helpers/postHelpers";
import { hasReferencedPostAuthor } from "@/helpers/referencedPostAuthor";
import { isThreadRootPostForEarnings } from "@/helpers/socialPaymentEarningsPostHelpers";
import { useLocale } from "@/hooks/useLocale";
import { useMutedWordsRevision } from "@/hooks/useMutedWordsRevision";
import useRecordPostViewOnDwell from "@/hooks/useRecordPostViewOnDwell";
import { useTargetPostForStats } from "@/hooks/useTargetPostForStats";
import type { AnyPostFragment } from "@/indexer/generated";
import DetailPostLayout from "./DetailPostLayout";
import PostStats from "./PostStats";

const EditHistory = lazy(() =>
  optionalImport(() => import("@/components/Shared/Modal/EditHistory"))
);
const PostActions = lazy(() =>
  firstScreenModule("PostActions", () =>
    optionalImport(() => import("./Actions"))
  )
);

interface FullPostProps {
  post: AnyPostFragment;
}

const MaybeMutedWordHider = ({
  children,
  match,
  postId
}: {
  children: ReactNode;
  match: MutedWord | null;
  postId: string;
}) => {
  if (!match) {
    return children;
  }

  return (
    <MutedWordPostHider match={match} postId={postId}>
      {children}
    </MutedWordPostHider>
  );
};

const resolvePublishedAt = (timestamp: unknown): Date | null => {
  if (timestamp instanceof Date) {
    return Number.isNaN(timestamp.getTime()) ? null : timestamp;
  }

  if (typeof timestamp !== "string" && typeof timestamp !== "number") {
    return null;
  }

  const parsed = new Date(timestamp);

  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

interface MetaItem {
  key: string;
  node: ReactNode;
}

const MetaGroup = ({ items }: { items: MetaItem[] }) =>
  items.length > 0 ? (
    <span className="flex shrink-0 items-center gap-x-1.5">
      {items.map((item, index) => (
        <Fragment key={item.key}>
          {index > 0 ? <span aria-hidden>·</span> : null}
          {item.node}
        </Fragment>
      ))}
    </span>
  ) : null;

const FullPost = ({ post }: FullPostProps) => {
  const { locale, t } = useLocale();
  const mutedWordsRevision = useMutedWordsRevision();
  const [showEditHistoryModal, setShowEditHistoryModal] = useState(false);

  const targetPost = isRepost(post) ? post?.repostOf : post;
  const statsPost = useTargetPostForStats(post) ?? targetPost;
  const { timestamp } = targetPost;
  const publishedAt = resolvePublishedAt(timestamp);
  const publishedAtIso = publishedAt?.toISOString();
  const threadRootAuthorAddress = useMemo((): string | null => {
    if (!targetPost || targetPost.__typename !== "Post") {
      return null;
    }

    if (isThreadRootPostForEarnings(targetPost)) {
      return targetPost.author.address;
    }

    const ancestors = buildCommentAncestorChainTopToBottom(targetPost);
    const rootPost = ancestors[0];

    if (!rootPost || !hasReferencedPostAuthor(rootPost)) {
      return null;
    }

    return rootPost.author.address;
  }, [targetPost]);
  const isFocusedThreadRoot = isThreadRootPostForEarnings(targetPost);

  const handleOpenEditHistory = useCallback(() => {
    hapticSelection();
    setShowEditHistoryModal(true);
  }, []);

  const handleCloseEditHistory = useCallback(() => {
    setShowEditHistoryModal(false);
  }, []);

  // One line under the post, on every screen: date and "edited", then the
  // counts that open a list. The app ("via Hey") and the image credit (the
  // author, already named above) only pushed it onto a second line.
  const postMetaItems: MetaItem[] = [];

  if (publishedAt && publishedAtIso) {
    postMetaItems.push({
      key: "time",
      node: (
        <time
          className="tabular-nums"
          dateTime={publishedAtIso}
          title={new Intl.DateTimeFormat(locale, {
            dateStyle: "full",
            timeStyle: "long"
          }).format(publishedAt)}
        >
          {formatLocalizedDateTime(timestamp, "fullPost")}
        </time>
      )
    });
  }

  if (targetPost.isEdited) {
    postMetaItems.push({
      key: "edited",
      node: (
        <button
          aria-label={t("post.editHistory.title")}
          className={cn(
            "-mx-1 inline-flex min-h-8 items-center px-1 text-text-secondary underline-offset-2 transition-colors duration-150 ease-standard hover:text-text-primary hover:underline"
          )}
          onClick={handleOpenEditHistory}
          type="button"
        >
          {t("post.editedLabel")}
        </button>
      )
    });
  }

  const isBlockedByMe = post.author.operations?.isBlockedByMe;
  const hasBlockedMe = post.author.operations?.hasBlockedMe;
  const mutedWordMatch = useMemo(
    () => getMutedWordFeedMatch(post),
    [mutedWordsRevision, post]
  );

  useRecordPostViewOnDwell(
    targetPost?.id,
    targetPost?.author?.address,
    Boolean(targetPost?.id) &&
      !targetPost.isDeleted &&
      !hasBlockedMe &&
      !isBlockedByMe
  );

  if (hasBlockedMe) {
    return <PostWarning message={getBlockedMeMessage(post.author, t)} />;
  }

  if (isBlockedByMe) {
    return <PostWarning message={getBlockedByMeMessage(post.author, t)} />;
  }

  return (
    <PostEarningsThreadProvider
      threadRootAuthorAddress={threadRootAuthorAddress}
    >
      <DetailPostLayout
        post={post}
        renderContent={(body) => (
          <MaybeMutedWordHider match={mutedWordMatch} postId={targetPost.id}>
            {body}
            <PostExclusiveReactionProvider post={targetPost}>
              <div className="mt-2.5 mb-1 flex flex-wrap items-center gap-x-3.5 text-text-secondary text-xs leading-none">
                <span className="inline-flex min-h-8 shrink-0 items-center gap-x-1.5 whitespace-nowrap">
                  <MetaGroup items={postMetaItems} />
                </span>
                <PostStats
                  post={statsPost}
                  showEarnings={isFocusedThreadRoot}
                  showEarningsZeroBalance={isFocusedThreadRoot}
                />
              </div>
              <div className="divider" />
              <Suspense
                fallback={
                  <PostActionsIconShell
                    className={DETAIL_POST_ACTIONS_CLASS}
                    post={post}
                  />
                }
              >
                <PostActions
                  className={DETAIL_POST_ACTIONS_CLASS}
                  post={post}
                  shareReactionProvider
                />
              </Suspense>
            </PostExclusiveReactionProvider>
          </MaybeMutedWordHider>
        )}
      />
      <DialogPresence>
        {showEditHistoryModal ? (
          <Modal
            onClose={handleCloseEditHistory}
            show={showEditHistoryModal}
            title={t("post.editHistory.title")}
          >
            <Suspense fallback={null}>
              <EditHistory postId={targetPost.id} />
            </Suspense>
          </Modal>
        ) : null}
      </DialogPresence>
    </PostEarningsThreadProvider>
  );
};

export default memo(FullPost);
