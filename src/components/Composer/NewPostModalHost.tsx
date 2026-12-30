import { memo, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import SoftErrorBoundary from "@/components/Common/SoftErrorBoundary";
import ComposerModalSkeleton from "@/components/Composer/ComposerModalSkeleton";
import NewPostComposerShell from "@/components/Composer/NewPostComposerShell";
import Alert from "@/components/Shared/UI/Alert";
import Button from "@/components/Shared/UI/Button";
import {
  clearComposerDraft,
  getActiveSavedDraftKey,
  getComposerDraftKey,
  persistComposerDraftFromStore
} from "@/helpers/composerDraftStorage";
import { hapticWarning } from "@/helpers/haptics";
import { lazyWithRetry } from "@/helpers/lazyWithRetry";
import { useLocale } from "@/hooks/useLocale";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import { useCollectActionStore } from "@/store/non-persisted/post/useCollectActionStore";
import { usePollActionStore } from "@/store/non-persisted/post/usePollActionStore";
import { usePostAttachmentStore } from "@/store/non-persisted/post/usePostAttachmentStore";
import {
  DEFAULT_AUDIO_POST,
  usePostAudioStore
} from "@/store/non-persisted/post/usePostAudioStore";
import { usePostContentWarningStore } from "@/store/non-persisted/post/usePostContentWarningStore";
import { usePostLicenseStore } from "@/store/non-persisted/post/usePostLicenseStore";
import { usePostRulesStore } from "@/store/non-persisted/post/usePostRulesStore";
import { usePostSpecialMetadataStore } from "@/store/non-persisted/post/usePostSpecialMetadataStore";
import { usePostStore } from "@/store/non-persisted/post/usePostStore";
import {
  DEFAULT_VIDEO_THUMBNAIL,
  usePostVideoStore
} from "@/store/non-persisted/post/usePostVideoStore";

/**
 * One `lazy` instance per attempt: `React.lazy` caches a rejected import, so
 * remounting the boundary with the same instance would re-throw the old error
 * without touching the network.
 */
const loadModalComposer = () =>
  lazyWithRetry(() => import("@/components/Composer/ModalComposer"), {
    delayMs: 400,
    retries: 2
  });
const ModalBodyLoader = () => <ComposerModalSkeleton />;

interface ComposerLoadFailureProps {
  message: string;
  onRetry: () => void;
  retryLabel: string;
}

/**
 * A failed composer chunk used to escalate to the page-level error screen,
 * throwing away the feed the user was reading. Keep the shell mounted and let
 * the retry remount the boundary instead.
 */
const ComposerLoadFailure = ({
  message,
  onRetry,
  retryLabel
}: ComposerLoadFailureProps) => (
  <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
    <p className="text-sm text-text-secondary">{message}</p>
    <Button onClick={onRetry} outline size="sm">
      {retryLabel}
    </Button>
  </div>
);

/**
 * Hosts the create/comment/edit composer sheet.
 * Use `mode="overlay"` when already inside an open Headless UI Dialog (Reels) —
 * a second Dialog becomes inert and blocks typing.
 */
const NewPostModalHost = ({
  darkSurface = false,
  mode = "dialog"
}: {
  darkSurface?: boolean;
  mode?: "dialog" | "overlay";
}) => {
  const { t } = useLocale();
  const {
    commentOn,
    modalFeed,
    modalGroup,
    setShow: setShowNewPostModal,
    show: showNewPostModal
  } = useNewPostModalStore();
  const {
    contentByComposerKey,
    editingPost,
    quotedPost,
    requestComposerReset,
    setEditingPost,
    setPostContent,
    setQuotedPost
  } = usePostStore();
  const { attachments, setAttachments } = usePostAttachmentStore();
  const { setAudioPost } = usePostAudioStore();
  const { setLicense } = usePostLicenseStore();
  const { setContentWarning } = usePostContentWarningStore();
  const { setRules } = usePostRulesStore();
  const { clearSpecialMetadata } = usePostSpecialMetadataStore();
  const { setVideoDurationInSeconds, setVideoThumbnail } = usePostVideoStore();
  const [showDiscardAlert, setShowDiscardAlert] = useState(false);
  // Decided when the alert opens, so its text holds still while it closes.
  const [canSaveDraft, setCanSaveDraft] = useState(false);
  // Remount key for the composer error boundary: bumping it retries the import.
  const [composerAttempt, setComposerAttempt] = useState(0);
  const ModalComposer = useMemo(loadModalComposer, [composerAttempt]);
  const discardLockRef = useRef(false);

  // A new attempt only reloads ModalComposer itself. A failed chunk inside it
  // stays failed until the page reloads, so the second press does that.
  const handleComposerRetry = () => {
    if (composerAttempt === 0) {
      setComposerAttempt(1);
      return;
    }

    persistComposerDraftFromStore(getActiveDraftKey());
    window.location.reload();
  };
  const { reset: resetCollectSettings } = useCollectActionStore();
  const { reset: resetPollSettings } = usePollActionStore();

  const getActiveDraftKey = () =>
    getComposerDraftKey({
      feed: modalFeed,
      postId: commentOn?.id
    });

  const clearComposerState = (activeDraftKey: string) => {
    setPostContent("", activeDraftKey);
    requestComposerReset(activeDraftKey);
    setShowNewPostModal(false);
    setEditingPost(undefined);
    setQuotedPost(undefined);
    setAttachments([]);
    clearSpecialMetadata();
    setRules(undefined);
    setVideoThumbnail(DEFAULT_VIDEO_THUMBNAIL);
    setVideoDurationInSeconds("");
    setAudioPost(DEFAULT_AUDIO_POST);
    setLicense(null);
    setContentWarning(null);
    resetCollectSettings();
    resetPollSettings();
  };

  const closeNewPostModal = () => {
    const activeDraftKey = getActiveDraftKey();

    if (editingPost) {
      clearComposerState(activeDraftKey);
      return;
    }

    persistComposerDraftFromStore(activeDraftKey);
    setQuotedPost(undefined);
    setShowNewPostModal(false);
  };

  useEffect(() => {
    if (showDiscardAlert) {
      discardLockRef.current = true;
      return;
    }

    const handle = window.setTimeout(() => {
      discardLockRef.current = false;
    }, 0);

    return () => window.clearTimeout(handle);
  }, [showDiscardAlert]);

  const handleRequestClose = () => {
    if (discardLockRef.current) {
      return;
    }

    const activeDraftKey = getActiveDraftKey();
    const draftText = (contentByComposerKey[activeDraftKey] ?? "").trim();
    const hasDraft = Boolean(draftText) || attachments.length > 0;

    if (!editingPost && hasDraft) {
      hapticWarning();
      discardLockRef.current = true;
      setCanSaveDraft(Boolean(draftText));
      setShowDiscardAlert(true);
      return;
    }

    closeNewPostModal();
  };

  const handleDismissDiscardAlert = () => {
    setShowDiscardAlert(false);
  };

  const handleDiscardDraft = () => {
    setShowDiscardAlert(false);

    const savedDraftKey = getActiveSavedDraftKey();

    if (savedDraftKey) {
      clearComposerDraft(savedDraftKey);
    }

    clearComposerState(getActiveDraftKey());
  };

  const handleSaveDraft = () => {
    const activeDraftKey = getActiveDraftKey();

    if (!persistComposerDraftFromStore(activeDraftKey)) {
      setShowDiscardAlert(false);
      toast.error(t("home.composer.saveDraftFailed"));
      return;
    }

    setShowDiscardAlert(false);
    clearComposerState(activeDraftKey);
    toast.success(t("home.composer.draftSaved"));
  };

  return (
    <>
      <NewPostComposerShell
        darkSurface={darkSurface}
        mode={mode}
        onClose={handleRequestClose}
        show={showNewPostModal}
        title={
          editingPost
            ? t("home.composer.editPost")
            : commentOn
              ? commentOn.commentOn
                ? t("home.composer.reply")
                : t("home.composer.comment")
              : quotedPost
                ? t("home.composer.quote")
                : t("home.composer.createPost")
        }
      >
        {showNewPostModal ? (
          <SoftErrorBoundary
            fallback={
              <ComposerLoadFailure
                message={t("home.composer.loadFailed")}
                onRetry={handleComposerRetry}
                retryLabel={t("shared.error.refresh")}
              />
            }
            key={composerAttempt}
          >
            <Suspense fallback={<ModalBodyLoader />}>
              <ModalComposer
                className="!rounded-none border-none shadow-none"
                feed={modalFeed}
                group={modalGroup}
                post={commentOn}
              />
            </Suspense>
          </SoftErrorBoundary>
        ) : null}
      </NewPostComposerShell>
      <Alert
        cancelText={t("home.composer.keepEditing")}
        confirmOnEnd
        confirmText={t(
          canSaveDraft ? "home.composer.saveDraft" : "home.composer.discard"
        )}
        description={t(
          canSaveDraft
            ? attachments.length > 0
              ? "home.composer.saveDraftMediaMessage"
              : "home.composer.saveDraftMessage"
            : "home.composer.discardMessage"
        )}
        destructive={!canSaveDraft}
        footer={
          canSaveDraft ? (
            <button
              className="min-h-11 w-full rounded-full font-semibold text-danger-text text-sm outline-hidden transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover"
              onClick={handleDiscardDraft}
              type="button"
            >
              {t("home.composer.discard")}
            </button>
          ) : null
        }
        onClose={handleDismissDiscardAlert}
        onConfirm={canSaveDraft ? handleSaveDraft : handleDiscardDraft}
        show={showDiscardAlert}
        title={t(
          canSaveDraft
            ? "home.composer.saveDraftTitle"
            : "home.composer.discardTitle"
        )}
      />
    </>
  );
};

export default memo(NewPostModalHost);
