import { useApolloClient } from "@apollo/client";
import {
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { useOnchainGmSuppressedNetworkIds } from "@/components/OnchainGm/OnchainGmSuppressionContext";
import { COMPOSER_MAX_CHARACTERS, MAX_IMAGE_UPLOAD } from "@/data/constants";
import { ERRORS } from "@/data/errors";
import getAccount from "@/helpers//getAccount";
import { createAudioPostSchema } from "@/helpers/audioPostSchema";
import { SHARE_INTENT_QUERY_KEYS } from "@/helpers/buildShareIntentPostContent";
import collectActionParams from "@/helpers/collectActionParams";
import {
  clearComposerDraft,
  getComposerDraftKey,
  getSavedDraftKey,
  readComposerDraft,
  setActiveSavedDraftKey,
  writeComposerDraft
} from "@/helpers/composerDraftStorage";
import {
  COMPOSER_FEED_PROFILE,
  COMPOSER_FEED_UNSET,
  isComposerFeedUnset,
  resolvePublishFeedAddress
} from "@/helpers/composerFeedDestination";
import errorToast from "@/helpers/errorToast";
import {
  firstHeyPostLink,
  resolveImageAttachmentUrl,
  resolveLinkPreviewUrl,
  shouldRevealComposerLink,
  stripHeyPostLink
} from "@/helpers/extractFirstExternalUrl";
import generateUUID from "@/helpers/generateUUID";
import getMentions from "@/helpers/getMentions";
import { getGifAttachmentSize, getGifAttachmentUrl } from "@/helpers/giphy";
import { hapticSelection, hapticWarning } from "@/helpers/haptics";
import hydrateComposerShareIntent from "@/helpers/hydrateComposerShareIntent";
import { imageAttachmentFromUrl } from "@/helpers/imageAttachmentFromUrl";
import { MOBILE_MAX_WIDTH_QUERY } from "@/helpers/mobileFeedPerformance";
import { parseOnchainGmCommand } from "@/helpers/onchainGm/parseOnchainGmCommand";
import type { PollCreateParams } from "@/helpers/pollAction";
import {
  getPollEndTimestampSeconds,
  normalizePollOptions,
  validatePollOptions
} from "@/helpers/pollConstraints";
import {
  hasPublishRecovery,
  holdPublishRecovery,
  openPublishRecovery
} from "@/helpers/publish/publishRecovery";
import { resolvePublishFee } from "@/helpers/publish/resolvePublishFee";
import {
  buildSocialPaymentPostRuleAttachConfig,
  parseSocialPaymentGroupAddress,
  readSocialPaymentGroupAddressFromPost
} from "@/helpers/socialPaymentPostRule";
import { failureReason, trackFunnel } from "@/helpers/trackFunnel";
import uploadMetadata from "@/helpers/uploadMetadata";
import { useMediaQuery } from "@/hooks/browserHooks";
import useCreatePost from "@/hooks/useCreatePost";
import useEditPost from "@/hooks/useEditPost";
import useLensAccountPublishFeeGate from "@/hooks/useLensAccountPublishFeeGate";
import { useLocale } from "@/hooks/useLocale";
import usePostMetadata from "@/hooks/usePostMetadata";
import { useHasTokenizedStockCard } from "@/hooks/useTokenizedStock";
import { formatTranslation } from "@/i18n/formatTranslation";
import {
  type PostActionConfigInput,
  PostDocument,
  type PostFragment,
  type PostRuleConfig
} from "@/indexer/generated";
import {
  newPostModalStore,
  useNewPostModalStore
} from "@/store/non-persisted/modal/useNewPostModalStore";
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
import {
  postStore,
  usePostStore
} from "@/store/non-persisted/post/usePostStore";
import {
  DEFAULT_VIDEO_THUMBNAIL,
  usePostVideoStore
} from "@/store/non-persisted/post/usePostVideoStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { IGif } from "@/types/giphy";
import type { NewAttachment } from "@/types/misc";
import { useEditorContext } from "./Editor";
import {
  ComposerContextProvider,
  type ComposerContextValue,
  type ComposerLayout
} from "./useComposerContext";

interface ComposerProviderProps {
  children: ReactNode;
  className?: string;
  feed?: string;
  group?: string;
  layout: ComposerLayout;
  post?: PostFragment;
}

const ComposerProvider = ({
  children,
  className,
  feed,
  group,
  layout,
  post
}: ComposerProviderProps) => {
  const isModal = layout === "modal";
  const { currentAccount } = useAccountStore();
  const { t } = useLocale();
  const isMobileViewport = useMediaQuery(MOBILE_MAX_WIDTH_QUERY);
  const shouldAutoFocusComposer = isModal && !isMobileViewport;
  const suppressedOnchainGmNetworkIds = useOnchainGmSuppressedNetworkIds();
  const editor = useEditorContext();
  const modalHydratedRef = useRef(false);
  const modalDraftSnapshotRef = useRef<{
    draftKey: string;
    markdown: string;
  } | null>(null);
  const audioPostSchema = useMemo(() => createAudioPostSchema(t), [t]);
  const draftKey = useMemo(
    () => getComposerDraftKey({ feed, postId: post?.id }),
    [feed, post?.id]
  );

  const { openComposeModal, setShow: setShowNewPostModal } =
    useNewPostModalStore();

  const {
    contentByComposerKey,
    editingPost,
    quotedPost,
    requestComposerReset,
    setPostContent,
    setEditingPost,
    setQuotedPost
  } = usePostStore();
  const postContent = contentByComposerKey[draftKey] ?? "";
  // Fixed when the composer opens: a quote added later by pasting a link stays
  // in the draft it was typed into.
  const savedDraftKey = useMemo(
    () => getSavedDraftKey(draftKey, postStore.getState().quotedPost?.id),
    [draftKey]
  );

  const { audioPost, setAudioPost } = usePostAudioStore();

  const {
    setVideoDurationInSeconds,
    setVideoThumbnail,
    videoDurationInSeconds,
    videoThumbnail
  } = usePostVideoStore();

  const { addAttachments, attachments, isUploading, setAttachments } =
    usePostAttachmentStore();
  const hasAttachmentsPendingUpload = attachments.some(
    (attachment) => !attachment.uri
  );

  const { setContentWarning } = usePostContentWarningStore();
  const { setLicense } = usePostLicenseStore();

  const { collectAction, reset: resetCollectSettings } = useCollectActionStore(
    (state) => state
  );
  const { pollAction, reset: resetPollSettings } = usePollActionStore(
    (state) => state
  );

  const { rules, setRules } = usePostRulesStore();
  const {
    articleTitle,
    clearSpecialMetadata,
    embedUrl,
    kind: specialKind,
    mintLink,
    transaction: specialTransaction
  } = usePostSpecialMetadataStore();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState<boolean>(false);
  const [postContentError, setPostContentError] = useState("");
  const [selectedFeed, setSelectedFeed] = useState<string>(
    () =>
      (isModal ? newPostModalStore.getState().modalDestination : undefined) ||
      feed ||
      COMPOSER_FEED_PROFILE
  );
  const [selectedGroupAddress, setSelectedGroupAddress] = useState<
    string | undefined
  >(parseSocialPaymentGroupAddress(group));
  const [isComposerFocused, setIsComposerFocused] = useState(false);
  const composerSurfaceRef = useRef<HTMLDivElement>(null);
  const composerExpandingRef = useRef(false);

  const client = useApolloClient();
  const getMetadata = usePostMetadata();
  const [searchParams, setSearchParams] = useSearchParams();

  const composerHydratedRef = useRef(false);
  const shareIntentHydratedRef = useRef(false);

  const hydrateComposer = useCallback(
    (markdown: string) => {
      setPostContent(markdown, draftKey);
      editor?.setMarkdown(markdown);
    },
    [draftKey, editor, setPostContent]
  );

  useEffect(() => {
    if (!isModal) {
      return;
    }

    let markdown = "";

    // Edit opens with content already in the store; never restore a stale
    // compose draft over the post being edited.
    if (!editingPost) {
      markdown = readComposerDraft(savedDraftKey).trim();
    }

    if (!markdown) {
      markdown = (
        postStore.getState().contentByComposerKey[draftKey] ?? ""
      ).trim();
    }

    modalDraftSnapshotRef.current = { draftKey, markdown };
    modalHydratedRef.current = false;
  }, [draftKey, editingPost, isModal, savedDraftKey]);

  useEffect(() => {
    if (!isModal || !editor || modalHydratedRef.current) {
      return;
    }

    const snapshot = modalDraftSnapshotRef.current;

    if (!snapshot || snapshot.draftKey !== draftKey) {
      return;
    }

    if (snapshot.markdown) {
      hydrateComposer(snapshot.markdown);
    }

    modalHydratedRef.current = true;
    setActiveSavedDraftKey(editingPost ? null : savedDraftKey);
  }, [draftKey, editingPost, editor, hydrateComposer, isModal, savedDraftKey]);

  useEffect(() => () => setActiveSavedDraftKey(null), []);

  const clearShareIntentParams = useCallback(() => {
    const nextParams = new URLSearchParams(searchParams);

    for (const key of SHARE_INTENT_QUERY_KEYS) {
      nextParams.delete(key);
    }

    setSearchParams(nextParams, { replace: true });
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (editingPost || post || !editor) {
      return;
    }

    if (searchParams.has("text")) {
      if (shareIntentHydratedRef.current) {
        return;
      }

      const params = new URLSearchParams(searchParams);
      shareIntentHydratedRef.current = true;
      composerHydratedRef.current = true;
      clearShareIntentParams();

      let cancelled = false;

      const hydrateShareIntent = async () => {
        const hydrated = await hydrateComposerShareIntent({
          client,
          editor,
          searchParams: params,
          setPostContent: (content) => setPostContent(content, draftKey)
        });

        if (cancelled || hydrated) {
          return;
        }

        shareIntentHydratedRef.current = false;
        composerHydratedRef.current = false;
      };

      void hydrateShareIntent();

      return () => {
        cancelled = true;
      };
    }

    if (composerHydratedRef.current) {
      return;
    }

    composerHydratedRef.current = true;

    const stored = readComposerDraft(savedDraftKey);

    if (stored) {
      hydrateComposer(stored);
    }
  }, [
    clearShareIntentParams,
    client,
    draftKey,
    editingPost,
    editor,
    hydrateComposer,
    post,
    savedDraftKey,
    searchParams,
    setPostContent
  ]);

  useEffect(() => {
    // Until the saved draft is on screen, an empty editor says nothing about it.
    if (editingPost || (isModal && !modalHydratedRef.current)) {
      return;
    }
    const handle = window.setTimeout(() => {
      writeComposerDraft(savedDraftKey, postContent);
    }, 250);
    return () => window.clearTimeout(handle);
  }, [editingPost, isModal, postContent, savedDraftKey]);

  const isComment = Boolean(post);
  const isQuote = Boolean(quotedPost);
  const { publishFeeAction, publishFeeWei } = resolvePublishFee(
    post,
    quotedPost,
    currentAccount?.address
  );
  const {
    canAffordPublishFee,
    nativeBalance,
    requiredFeeWei: publishFeeRequiredWei
  } = useLensAccountPublishFeeGate({
    action: publishFeeAction,
    enabled: !editingPost,
    feeWei: publishFeeWei
  });
  const hasAudio = attachments[0]?.type === "Audio";
  const hasVideo = attachments[0]?.type === "Video";
  const videoDuration = Number.parseFloat(videoDurationInSeconds);
  const hasValidVideoMetadata =
    !hasVideo ||
    (Boolean(videoThumbnail.url) &&
      Number.isFinite(videoDuration) &&
      videoDuration > 0);

  const submittedDraftRef = useRef("");

  const reset = (): string | null => {
    const recoveryId = holdPublishRecovery({
      attachments,
      commentOn: post ?? null,
      content: postContent,
      destination: selectedFeed,
      draftKey,
      feed,
      group: selectedGroupAddress,
      pollAction: pollAction.enabled ? pollAction : null,
      quotedPost: quotedPost ?? null
    });
    // An edit never touches the saved draft of a new post.
    if (!editingPost) {
      clearComposerDraft(savedDraftKey);
    }
    requestComposerReset(draftKey);
    // In its sheet the editor goes with the sheet, which leaves the screen with
    // the text that was sent. Anywhere else it stays, and has to empty.
    if (!(isModal && newPostModalStore.getState().show)) {
      editor?.setMarkdown("");
    }
    setIsSubmitting(false);
    setPostContent("", draftKey);
    setAttachments([]);
    setQuotedPost(undefined);
    setEditingPost(undefined);
    setRules(undefined);
    setVideoThumbnail(DEFAULT_VIDEO_THUMBNAIL);
    setVideoDurationInSeconds("");
    setAudioPost(DEFAULT_AUDIO_POST);
    setLicense(null);
    setContentWarning(null);
    resetCollectSettings();
    resetPollSettings();
    clearSpecialMetadata();
    setSelectedFeed(feed || COMPOSER_FEED_UNSET);
    setSelectedGroupAddress(parseSocialPaymentGroupAddress(group));
    setShowNewPostModal(false);
    setIsComposerFocused(false);
    return recoveryId;
  };

  const onCompleted = () => reset();

  const onError = useCallback(
    (error?: unknown, recoveryId?: string | null) => {
      setIsSubmitting(false);

      if (recoveryId && hasPublishRecovery(recoveryId)) {
        const restored = openPublishRecovery(recoveryId);

        if (restored === "busy") {
          toast(t("post.publish.draftBusy"), {
            action: {
              label: t("post.publish.openDraft"),
              onClick: () => {
                openPublishRecovery(recoveryId);
              }
            },
            duration: 8000
          });
        }

        submittedDraftRef.current = "";
        errorToast(error);
        return;
      }

      const submittedDraft = submittedDraftRef.current;
      const currentDraft =
        postStore.getState().contentByComposerKey[draftKey] ?? "";

      if (submittedDraft && !currentDraft.trim()) {
        setPostContent(submittedDraft, draftKey);
        editor?.setMarkdown(submittedDraft);

        writeComposerDraft(savedDraftKey, submittedDraft);
      }

      submittedDraftRef.current = "";
      errorToast(error);
    },
    [draftKey, editor, savedDraftKey, setPostContent, t]
  );

  const { createPost, dismissPublishProgressToast, showPublishProgressToast } =
    useCreatePost({
      commentOn: post,
      onCompleted,
      onError,
      onFeeAbandoned: () => setIsSubmitting(false),
      onFeeStepRetryable: () => setIsSubmitting(false),
      // Edit reuses quote preview (QuoteEmbedPost); create always stores a full PostFragment.
      quoteOf: editingPost
        ? undefined
        : (quotedPost as PostFragment | undefined)
    });

  const { editPost } = useEditPost({
    onCompleted,
    onError
  });

  useEffect(() => {
    setSelectedFeed(feed || COMPOSER_FEED_UNSET);
    setSelectedGroupAddress(parseSocialPaymentGroupAddress(group));
  }, [feed, group]);

  useEffect(() => {
    setPostContentError("");
  }, [audioPost]);

  useEffect(() => {
    if (postContent.length > COMPOSER_MAX_CHARACTERS) {
      setPostContentError(t("home.composer.validation.contentMax"));
      return;
    }

    if (getMentions(postContent).length > 50) {
      setPostContentError(t("home.composer.validation.mentionsMax"));
      return;
    }

    setPostContentError("");
  }, [postContent, t]);

  const hasTokenizedStockCard = useHasTokenizedStockCard(postContent);
  const hasVisualAttachment = attachments.some(
    (attachment) => attachment.type === "Image" || attachment.type === "Video"
  );
  const [linkPreviewUrl, setLinkPreviewUrl] = useState<string | null>(null);
  const [commentQuoteCandidate, setCommentQuoteCandidate] =
    useState<PostFragment | null>(null);
  const previousPostContentRef = useRef(postContent);
  const attachedImageUrlsRef = useRef(new Set<string>());
  const quotedSlugAttemptsRef = useRef(new Set<string>());
  const commentQuoteCandidateRef = useRef<PostFragment | null>(null);
  const commentQuoteAttemptsRef = useRef(new Set<string>());
  const commentQuotePreviousContentRef = useRef(postContent);
  const postContentRef = useRef(postContent);
  postContentRef.current = postContent;

  const isCommentRef = useRef(isComment);
  isCommentRef.current = isComment;

  useEffect(() => {
    const previousContent = previousPostContentRef.current;
    const imageUrl = resolveImageAttachmentUrl(postContent);

    if (
      imageUrl &&
      attachments.length < MAX_IMAGE_UPLOAD &&
      !attachments.some((attachment) => attachment.uri === imageUrl) &&
      !attachedImageUrlsRef.current.has(imageUrl) &&
      shouldRevealComposerLink({
        nextContent: postContent,
        previousContent,
        url: imageUrl
      })
    ) {
      attachedImageUrlsRef.current.add(imageUrl);
      addAttachments([imageAttachmentFromUrl(imageUrl)]);
    }

    for (const knownUrl of attachedImageUrlsRef.current) {
      const bare = knownUrl.replace(/^https?:\/\//i, "");

      if (!postContent.includes(knownUrl) && !postContent.includes(bare)) {
        attachedImageUrlsRef.current.delete(knownUrl);
      }
    }

    const heyPost = firstHeyPostLink(postContent);

    for (const slug of quotedSlugAttemptsRef.current) {
      if (!postContent.includes(`/posts/${slug}`)) {
        quotedSlugAttemptsRef.current.delete(slug);
      }
    }

    if (
      heyPost &&
      !isComment &&
      !editingPost &&
      !quotedPost &&
      !quotedSlugAttemptsRef.current.has(heyPost.slug) &&
      shouldRevealComposerLink({
        nextContent: postContent,
        previousContent,
        url: heyPost.url
      })
    ) {
      quotedSlugAttemptsRef.current.add(heyPost.slug);
      const requestedSlug = heyPost.slug;
      const requestedUrl = heyPost.url;

      void client
        .query({
          fetchPolicy: "cache-first",
          query: PostDocument,
          variables: { request: { post: requestedSlug } }
        })
        .then((result) => {
          const publication = result.data?.post;
          const latest = postStore.getState();
          const stillThere = postContentRef.current.includes(requestedUrl);

          if (
            !stillThere ||
            latest.quotedPost ||
            latest.editingPost ||
            publication?.__typename !== "Post" ||
            publication.isDeleted
          ) {
            return;
          }

          setQuotedPost(publication);
        })
        .catch(() => undefined);
    }

    const candidate =
      hasVisualAttachment || hasTokenizedStockCard
        ? null
        : resolveLinkPreviewUrl(postContent);

    if (!candidate) {
      setLinkPreviewUrl(null);
    } else if (
      shouldRevealComposerLink({
        nextContent: postContent,
        previousContent,
        url: candidate
      })
    ) {
      setLinkPreviewUrl(candidate);
    } else {
      setLinkPreviewUrl((current) => (current === candidate ? current : null));
    }

    previousPostContentRef.current = postContent;
  }, [
    addAttachments,
    attachments,
    client,
    editingPost,
    hasTokenizedStockCard,
    hasVisualAttachment,
    isComment,
    postContent,
    quotedPost,
    setQuotedPost
  ]);

  // A publication is either a comment or a quote, never both. When someone
  // pastes a Hey post link into a reply the link is resolved here so the
  // composer can offer the switch to a quote instead of dropping it.
  useEffect(() => {
    const previousContent = commentQuotePreviousContentRef.current;
    commentQuotePreviousContentRef.current = postContent;

    const clearCandidate = () => {
      if (!commentQuoteCandidateRef.current) {
        return;
      }

      commentQuoteCandidateRef.current = null;
      setCommentQuoteCandidate(null);
    };

    if (!isComment || editingPost) {
      clearCandidate();
      commentQuoteAttemptsRef.current.clear();
      return;
    }

    const heyPost = firstHeyPostLink(postContent);

    if (!heyPost) {
      clearCandidate();
      commentQuoteAttemptsRef.current.clear();
      return;
    }

    // Wait for the link to be finished before asking the indexer for it, the
    // same way the compose auto-quote waits instead of querying every keystroke.
    if (
      !shouldRevealComposerLink({
        nextContent: postContent,
        previousContent,
        url: heyPost.url
      })
    ) {
      return;
    }

    if (
      commentQuoteCandidateRef.current?.slug === heyPost.slug ||
      commentQuoteAttemptsRef.current.has(heyPost.slug)
    ) {
      return;
    }

    commentQuoteAttemptsRef.current.add(heyPost.slug);

    void client
      .query({
        fetchPolicy: "cache-first",
        query: PostDocument,
        variables: { request: { post: heyPost.slug } }
      })
      .then((result) => {
        const publication = result.data?.post;
        const stillCommenting =
          isCommentRef.current &&
          !postStore.getState().editingPost &&
          firstHeyPostLink(postContentRef.current)?.slug === heyPost.slug;

        if (
          !stillCommenting ||
          publication?.__typename !== "Post" ||
          publication.isDeleted
        ) {
          return;
        }

        commentQuoteCandidateRef.current = publication;
        setCommentQuoteCandidate(publication);
      })
      .catch(() => undefined);
  }, [client, editingPost, isComment, postContent]);

  const handleConvertCommentToQuote = useCallback(() => {
    const target = commentQuoteCandidate;

    if (!target) {
      return;
    }

    const heyPost = firstHeyPostLink(postContent);
    const composeKey = getComposerDraftKey({});
    const existingDraft =
      postStore.getState().contentByComposerKey[composeKey] ?? "";
    const carriedContent = heyPost
      ? stripHeyPostLink(postContent, heyPost.url)
      : postContent.trim();
    const nextContent = [existingDraft.trim(), carriedContent]
      .filter((part) => part.length > 0)
      .join("\n\n");

    hapticSelection();

    commentQuoteCandidateRef.current = null;
    commentQuoteAttemptsRef.current.clear();
    setCommentQuoteCandidate(null);

    // The comment draft is abandoned, so reopening it cannot restore a link
    // that now lives in the quote composer.
    clearComposerDraft(savedDraftKey);
    setPostContent("", draftKey);

    setPostContent(nextContent, composeKey);

    writeComposerDraft(getSavedDraftKey(composeKey, target.id), nextContent);

    setQuotedPost(target);
    openComposeModal();
  }, [
    commentQuoteCandidate,
    draftKey,
    openComposeModal,
    postContent,
    savedDraftKey,
    setPostContent,
    setQuotedPost
  ]);

  const parsedOnchainGmCommand = useMemo(
    () => parseOnchainGmCommand(postContent),
    [postContent]
  );
  const onchainGmCommand = useMemo(() => {
    if (!parsedOnchainGmCommand) {
      return null;
    }

    return suppressedOnchainGmNetworkIds.includes(
      parsedOnchainGmCommand.networkId
    )
      ? null
      : parsedOnchainGmCommand;
  }, [parsedOnchainGmCommand, suppressedOnchainGmNetworkIds]);

  const characterCount = postContent.length;
  const hasSpecialMetadata =
    specialKind === "article" ||
    (specialKind === "embed" && Boolean(embedUrl)) ||
    (specialKind === "mint" && Boolean(mintLink)) ||
    (specialKind === "transaction" && Boolean(specialTransaction?.txHash));
  const hasComposerContent =
    postContent.trim().length > 0 ||
    attachments.length > 0 ||
    (hasSpecialMetadata && specialKind !== "article") ||
    pollAction.enabled;
  const pollOptionError = pollAction.enabled
    ? validatePollOptions(normalizePollOptions(pollAction.options))
    : null;
  const isPollInvalid =
    pollAction.enabled && (!postContent.trim() || Boolean(pollOptionError));
  const hasValidationError =
    characterCount > COMPOSER_MAX_CHARACTERS ||
    getMentions(postContent).length > 50 ||
    isPollInvalid;
  const canSubmitContent =
    hasComposerContent &&
    !hasValidationError &&
    hasValidVideoMetadata &&
    (specialKind !== "article" || postContent.trim().length > 0);
  const isSubmitBlocked =
    isSubmitting ||
    isUploading ||
    hasAttachmentsPendingUpload ||
    videoThumbnail.uploading;
  const isPublishFeeBlocked = !editingPost && !canAffordPublishFee;
  const needsFeedDestination =
    !isComment && !isQuote && !editingPost && isComposerFeedUnset(selectedFeed);
  const isPostDisabled =
    isSubmitBlocked ||
    !canSubmitContent ||
    isPublishFeeBlocked ||
    needsFeedDestination;
  const useOutlinePostButton =
    (!canSubmitContent || isPublishFeeBlocked || needsFeedDestination) &&
    !isSubmitBlocked;

  const supportsCollapsedComposer = !isModal && !isComment;
  const isComposerExpanded =
    !supportsCollapsedComposer ||
    isComposerFocused ||
    hasComposerContent ||
    Boolean(quotedPost) ||
    Boolean(editingPost) ||
    showEmojiPicker ||
    isUploading ||
    hasAttachmentsPendingUpload;
  const showPublishFeeBalanceAlert = isPublishFeeBlocked && isComposerExpanded;

  const handleComposerFocus = () => {
    setIsComposerFocused(true);
  };

  const handleComposerBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (composerExpandingRef.current) {
      return;
    }

    const nextTarget = event.relatedTarget;

    if (
      nextTarget instanceof Node &&
      composerSurfaceRef.current?.contains(nextTarget)
    ) {
      return;
    }

    setIsComposerFocused(false);
  };

  const focusComposerEditor = useCallback(() => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        editor?.focusEnd();
        composerExpandingRef.current = false;
      });
    });
  }, [editor]);

  const handleCollapsedComposerClick = () => {
    hapticSelection();
    composerExpandingRef.current = true;
    setIsComposerFocused(true);
    focusComposerEditor();
  };

  const handleCollapsedComposerMouseDown = (
    event: MouseEvent<HTMLButtonElement>
  ) => {
    event.preventDefault();
  };

  const handleCollapsedComposerKeyDown = (
    event: KeyboardEvent<HTMLDivElement>
  ) => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }

    event.preventDefault();
    handleCollapsedComposerClick();
  };

  const handleToolbarPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.stopPropagation();

    if (!supportsCollapsedComposer || isComposerExpanded) {
      return;
    }

    setIsComposerFocused(true);
  };

  const handleRemoveQuotedPost = useCallback(() => {
    hapticSelection();
    setQuotedPost(undefined);
  }, [setQuotedPost]);

  const handleDismissEmojiPicker = () => {
    setShowEmojiPicker(false);
  };

  const getTitlePrefix = () => {
    if (hasVideo) {
      return t("home.contentFeed.video");
    }

    if (isComment) {
      return t("home.composer.comment");
    }

    if (isQuote) {
      return t("home.composer.quote");
    }

    return t("home.composer.post");
  };

  const handleCreatePost = async () => {
    if (!currentAccount) {
      hapticWarning();
      return toast.error(t("common.errors.signWallet"));
    }

    if (
      !isComment &&
      !isQuote &&
      !editingPost &&
      !feed &&
      isComposerFeedUnset(selectedFeed)
    ) {
      hapticWarning();
      return toast.error(t("home.composer.selectDestination"));
    }

    try {
      setIsSubmitting(true);
      if (hasAudio) {
        setPostContentError("");
        const parsedData = audioPostSchema.safeParse(audioPost);
        if (!parsedData.success) {
          const issue = parsedData.error.issues[0];
          setIsSubmitting(false);
          hapticWarning();
          return setPostContentError(issue.message);
        }
      }

      if (
        !postContent.length &&
        !attachments.length &&
        !pollAction.enabled &&
        !(
          (specialKind === "embed" && embedUrl) ||
          (specialKind === "mint" && mintLink) ||
          (specialKind === "transaction" && specialTransaction?.txHash)
        )
      ) {
        setIsSubmitting(false);
        hapticWarning();
        return setPostContentError(
          isComment
            ? t("home.composer.validation.emptyComment")
            : isQuote
              ? t("home.composer.validation.emptyQuote")
              : t("home.composer.validation.emptyPost")
        );
      }

      if (pollAction.enabled && !postContent.trim()) {
        setIsSubmitting(false);
        hapticWarning();
        return setPostContentError(
          t("home.composer.validation.pollEmptyQuestion")
        );
      }

      if (pollAction.enabled) {
        const pollError = validatePollOptions(
          normalizePollOptions(pollAction.options)
        );
        if (pollError) {
          setIsSubmitting(false);
          hapticWarning();
          return setPostContentError(
            t(
              pollError === "pollDuplicateOptions"
                ? "home.composer.validation.pollDuplicateOptions"
                : pollError === "pollOptionCount"
                  ? "home.composer.validation.pollOptionCount"
                  : "home.composer.validation.pollOptionLength"
            )
          );
        }
      }

      if (!hasValidVideoMetadata) {
        setIsSubmitting(false);
        hapticWarning();
        return setPostContentError(
          t("home.composer.validation.videoThumbnail")
        );
      }

      setPostContentError("");

      if (!editingPost) {
        showPublishProgressToast();
      }

      const baseMetadata = {
        content: postContent.length > 0 ? postContent : undefined,
        title: hasAudio
          ? audioPost.title
          : formatTranslation(t("home.composer.authoredTitle"), {
              type: getTitlePrefix(),
              username: getAccount(currentAccount).username
            })
      };

      const metadata = getMetadata({ baseMetadata });
      if (!metadata) {
        throw new Error(ERRORS.SomethingWentWrong);
      }

      const contentUri = await uploadMetadata(metadata).catch((error) => {
        if (!editingPost) {
          trackFunnel("publish_failed", {
            kind: isComment ? "comment" : isQuote ? "quote" : "post",
            reason: failureReason(error)
          });
        }

        throw error;
      });

      if (editingPost) {
        submittedDraftRef.current = "";
        umami.track("edit_post");
        return await editPost({
          variables: { request: { contentUri, post: editingPost?.id } }
        });
      }

      submittedDraftRef.current = postContent;

      umami.track(isComment ? "comment" : isQuote ? "quote" : "create_post");

      const postActions: PostActionConfigInput[] = [];
      if (collectAction.enabled) {
        const collectParams = collectActionParams(collectAction);
        if (collectParams) {
          postActions.push(collectParams);
        }
      }

      let pendingPoll: PollCreateParams | null = null;
      if (pollAction.enabled) {
        pendingPoll = {
          allowMultipleAnswers: pollAction.allowMultipleAnswers,
          endTimestamp: getPollEndTimestampSeconds(pollAction.durationPresetId),
          options: normalizePollOptions(pollAction.options)
        };
      }

      const postRulesRequired: PostRuleConfig[] = [];
      const attachGroup =
        parseSocialPaymentGroupAddress(selectedGroupAddress) ??
        readSocialPaymentGroupAddressFromPost(quotedPost);

      if (!isComment) {
        postRulesRequired.push({
          unknownRule: buildSocialPaymentPostRuleAttachConfig(
            attachGroup ? { group: attachGroup } : undefined
          )
        });
      }

      if (rules) {
        postRulesRequired.push({ followersOnlyRule: rules });
      }

      const resolvedFeed = resolvePublishFeedAddress({
        composerFeed: selectedFeed || feed,
        isComment,
        isQuote,
        referencedPost: isComment ? post : quotedPost
      });

      return await createPost({
        pendingPoll,
        pendingPreview: {
          attachments: attachments
            .filter((attachment) => Boolean(attachment.previewUri))
            .map((attachment) => ({
              previewUri: attachment.previewUri,
              type: attachment.type
            })),
          content: postContent
        },
        variables: {
          request: {
            contentUri,
            ...(resolvedFeed && { feed: resolvedFeed }),
            ...(isComment && { commentOn: { post: post?.id } }),
            ...(isQuote && { quoteOf: { post: quotedPost?.id } }),
            ...(postActions.length > 0 && { actions: postActions }),
            ...(postRulesRequired.length > 0 && {
              rules: { required: postRulesRequired }
            })
          }
        }
      });
    } catch (error) {
      if (!editingPost) {
        dismissPublishProgressToast();
      }
      console.error("[Hey ComposerProvider] handleCreatePost failed", error);
      onError(error);
    }
  };

  const setGifAttachment = (gif: IGif) => {
    const size = getGifAttachmentSize(gif);
    const uri = getGifAttachmentUrl(gif);
    const attachment: NewAttachment = {
      id: generateUUID(),
      mimeType: "image/gif",
      previewUri: uri,
      type: "Image",
      uri,
      ...(size ?? {})
    };
    addAttachments([attachment]);
  };

  const contextValue: ComposerContextValue = {
    actions: {
      handleCollapsedComposerClick,
      handleCollapsedComposerKeyDown,
      handleCollapsedComposerMouseDown,
      handleComposerBlur,
      handleComposerFocus,
      handleConvertCommentToQuote,
      handleCreatePost,
      handleDismissEmojiPicker,
      handleRemoveQuotedPost,
      handleToolbarPointerDown,
      setGifAttachment,
      setSelectedFeed: (nextFeed, nextGroup) => {
        setSelectedFeed(nextFeed);
        setSelectedGroupAddress(parseSocialPaymentGroupAddress(nextGroup));
      },
      setShowEmojiPicker
    },
    meta: {
      className,
      composerSurfaceRef,
      draftKey,
      feed,
      layout,
      selectedFeed,
      shouldAutoFocusComposer
    },
    state: {
      articleTitle: specialKind === "article" ? articleTitle : null,
      attachments,
      characterCount,
      commentOn: post,
      commentQuoteCandidate,
      editingPost,
      embedUrl: specialKind === "embed" ? embedUrl : null,
      isComment,
      isComposerExpanded,
      isPostDisabled,
      isSubmitting,
      linkPreviewUrl,
      mintLink: specialKind === "mint" ? mintLink : null,
      nativeBalance,
      needsFeedDestination,
      onchainGmCommand,
      postContent,
      postContentError,
      publishFeeRequiredWei: editingPost ? null : publishFeeRequiredWei,
      quotedPost,
      showEmojiPicker,
      showPublishFeeBalanceAlert,
      specialTransaction:
        specialKind === "transaction" ? specialTransaction : null,
      supportsCollapsedComposer,
      useOutlinePostButton
    }
  };

  return (
    <ComposerContextProvider value={contextValue}>
      {children}
    </ComposerContextProvider>
  );
};

export default ComposerProvider;
