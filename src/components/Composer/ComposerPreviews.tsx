import {
  DocumentTextIcon,
  ExclamationTriangleIcon,
  ShieldCheckIcon,
  XMarkIcon
} from "@heroicons/react/24/outline";
import { lazy, Suspense, useEffect } from "react";
import { useComposerContext } from "@/components/Composer/useComposerContext";
import OnchainGmCard from "@/components/OnchainGm/LazyOnchainGmCard";
import Wrapper from "@/components/Shared/Embed/Wrapper";
import EmbedPlayer from "@/components/Shared/Post/EmbedPlayer";
import Button from "@/components/Shared/UI/Button";
import { H6 } from "@/components/Shared/UI/Typography";
import {
  COMPOSER_PREVIEW_INSET_CLASS,
  FEED_LINK_PREVIEW_SHELL_CLASS
} from "@/data/constants";
import cn from "@/helpers/cn";
import { parseEmbedPlayerFromUrl } from "@/helpers/embedPlayer";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { useLocale } from "@/hooks/useLocale";
import { ContentWarning } from "@/indexer/generated";
import { usePollActionStore } from "@/store/non-persisted/post/usePollActionStore";
import { usePostAttachmentStore } from "@/store/non-persisted/post/usePostAttachmentStore";
import { usePostContentWarningStore } from "@/store/non-persisted/post/usePostContentWarningStore";
import { usePostRulesStore } from "@/store/non-persisted/post/usePostRulesStore";
import {
  type PostSpecialMetadataKind,
  usePostSpecialMetadataStore
} from "@/store/non-persisted/post/usePostSpecialMetadataStore";

const LinkPreviewCard = lazy(
  () => import("@/components/Shared/Post/LinkPreviewCard")
);
const MintPreviewCard = lazy(
  () => import("@/components/Shared/Post/MintPreviewCard")
);
const EmbedPreviewCard = lazy(
  () => import("@/components/Shared/Post/EmbedPreviewCard")
);
const TransactionPreviewCard = lazy(
  () => import("@/components/Shared/Post/TransactionPreviewCard")
);
const ComposerStockPreview = lazy(
  () => import("@/components/Composer/ComposerStockPreview")
);
const QuotedPost = lazy(() => import("@/components/Post/QuotedPost"));
const NewAttachments = lazy(
  () => import("@/components/Composer/NewAttachments")
);
const ComposerPollPreview = lazy(
  () => import("@/components/Composer/Actions/PollSettings/ComposerPollPreview")
);

const MEDIA_ERROR_DISMISS_MS = 6000;

const CONTENT_WARNING_LABEL_KEYS: Record<
  ContentWarning,
  | "home.composer.contentWarning.nsfw"
  | "home.composer.contentWarning.sensitive"
  | "home.composer.contentWarning.spoiler"
> = {
  [ContentWarning.Nsfw]: "home.composer.contentWarning.nsfw",
  [ContentWarning.Sensitive]: "home.composer.contentWarning.sensitive",
  [ContentWarning.Spoiler]: "home.composer.contentWarning.spoiler"
};

const SPECIAL_KIND_LABEL_KEYS: Record<
  PostSpecialMetadataKind,
  | "home.composer.special.article"
  | "home.composer.special.embed"
  | "home.composer.special.mint"
  | "home.composer.special.transaction"
> = {
  article: "home.composer.special.article",
  embed: "home.composer.special.embed",
  mint: "home.composer.special.mint",
  transaction: "home.composer.special.transaction"
};

const activeChipClassName =
  "inline-flex items-center gap-1.5 rounded-full border border-border-default bg-surface-inset py-1 pr-1.5 pl-2.5 text-xs font-medium text-text-primary";

const activeChipClearClassName = cn(
  "inline-flex size-5 items-center justify-center rounded-full text-text-secondary transition-colors duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary",
  FOCUS_RING_CLASS
);

const ComposerPreviews = () => {
  const { actions, state } = useComposerContext();
  const { t } = useLocale();
  const { pollAction } = usePollActionStore();
  const { mediaError, mediaErrorNonce, setMediaError } =
    usePostAttachmentStore();
  const { contentWarning, setContentWarning } = usePostContentWarningStore();
  const { rules, setRules } = usePostRulesStore();
  const { clearSpecialMetadata, kind } = usePostSpecialMetadataStore();

  useEffect(() => {
    if (!mediaError) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setMediaError("");
    }, MEDIA_ERROR_DISMISS_MS);

    return () => window.clearTimeout(timeoutId);
  }, [mediaError, mediaErrorNonce, setMediaError]);

  const composerEmbed = state.linkPreviewUrl
    ? parseEmbedPlayerFromUrl(
        state.linkPreviewUrl,
        typeof window === "undefined" ? "hey.xyz" : window.location.hostname
      )
    : null;

  const hasActiveOptionChips = Boolean(rules || contentWarning || kind);

  return (
    <Suspense fallback={null}>
      {hasActiveOptionChips ? (
        <div
          className={cn(
            "mt-2 flex flex-wrap items-center gap-1.5",
            COMPOSER_PREVIEW_INSET_CLASS
          )}
        >
          {rules ? (
            <span className={activeChipClassName}>
              <ShieldCheckIcon
                aria-hidden
                className="size-icon-xs text-brand-text"
              />
              <span>{t("home.composer.rules.toolbar")}</span>
              <button
                aria-label={t("home.composer.reset")}
                className={activeChipClearClassName}
                onClick={() => {
                  hapticSelection();
                  setRules(undefined);
                }}
                type="button"
              >
                <XMarkIcon aria-hidden className="size-icon-2xs" />
              </button>
            </span>
          ) : null}
          {contentWarning ? (
            <span className={activeChipClassName}>
              <ExclamationTriangleIcon
                aria-hidden
                className="size-icon-xs text-warning-text"
              />
              <span>{t(CONTENT_WARNING_LABEL_KEYS[contentWarning])}</span>
              <button
                aria-label={t("home.composer.reset")}
                className={activeChipClearClassName}
                onClick={() => {
                  hapticSelection();
                  setContentWarning(null);
                }}
                type="button"
              >
                <XMarkIcon aria-hidden className="size-icon-2xs" />
              </button>
            </span>
          ) : null}
          {kind ? (
            <span className={activeChipClassName}>
              <DocumentTextIcon
                aria-hidden
                className="size-icon-xs text-brand-text"
              />
              <span>{t(SPECIAL_KIND_LABEL_KEYS[kind])}</span>
              <button
                aria-label={t("home.composer.special.clear")}
                className={activeChipClearClassName}
                onClick={() => {
                  hapticSelection();
                  clearSpecialMetadata();
                }}
                type="button"
              >
                <XMarkIcon aria-hidden className="size-icon-2xs" />
              </button>
            </span>
          ) : null}
        </div>
      ) : null}
      {state.commentQuoteCandidate ? (
        <div
          className={cn(
            "mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2",
            COMPOSER_PREVIEW_INSET_CLASS
          )}
        >
          <p className="min-w-0 flex-1 text-sm text-text-secondary">
            {t("home.composer.quoteInsteadHint")}
          </p>
          <Button
            onClick={actions.handleConvertCommentToQuote}
            outline
            size="sm"
            type="button"
          >
            {t("home.composer.quoteInsteadAction")}
          </Button>
        </div>
      ) : null}
      {state.linkPreviewUrl ? (
        <div className={COMPOSER_PREVIEW_INSET_CLASS}>
          {composerEmbed ? (
            <EmbedPlayer player={composerEmbed} />
          ) : (
            <LinkPreviewCard url={state.linkPreviewUrl} />
          )}
        </div>
      ) : null}
      {state.mintLink ? (
        <div className={COMPOSER_PREVIEW_INSET_CLASS}>
          <MintPreviewCard
            className={FEED_LINK_PREVIEW_SHELL_CLASS}
            url={state.mintLink}
          />
        </div>
      ) : null}
      {state.embedUrl ? (
        <div className={COMPOSER_PREVIEW_INSET_CLASS}>
          <EmbedPreviewCard url={state.embedUrl} />
        </div>
      ) : null}
      {state.specialTransaction ? (
        <div className={COMPOSER_PREVIEW_INSET_CLASS}>
          <TransactionPreviewCard
            chainId={state.specialTransaction.chainId}
            className={FEED_LINK_PREVIEW_SHELL_CLASS}
            txHash={state.specialTransaction.txHash}
            type={state.specialTransaction.type}
          />
        </div>
      ) : null}
      {state.onchainGmCommand ? (
        <div className={COMPOSER_PREVIEW_INSET_CLASS}>
          <OnchainGmCard
            className="mt-3 w-full"
            networkId={state.onchainGmCommand.networkId}
            preview
          />
        </div>
      ) : null}
      {state.postContentError ? (
        <H6
          className={cn(
            "mt-1 pb-3 text-danger-text",
            COMPOSER_PREVIEW_INSET_CLASS
          )}
        >
          {state.postContentError}
        </H6>
      ) : null}
      {mediaError ? (
        <p
          className={cn(
            "mt-1 pb-3 font-semibold text-danger-text text-sm",
            COMPOSER_PREVIEW_INSET_CLASS
          )}
          role="alert"
        >
          {mediaError}
        </p>
      ) : null}
      {pollAction.enabled ? <ComposerPollPreview /> : null}
      {state.attachments.length > 0 ? (
        <NewAttachments attachments={state.attachments} />
      ) : null}
      {state.postContent.includes("$") ? (
        <div className={COMPOSER_PREVIEW_INSET_CLASS}>
          <ComposerStockPreview content={state.postContent} />
        </div>
      ) : null}
      {state.quotedPost ? (
        <Wrapper
          className={cn("mt-3", COMPOSER_PREVIEW_INSET_CLASS)}
          zeroPadding
        >
          <QuotedPost
            mediaDensity={
              state.attachments.length > 0 ? "quotedNested" : "quoted"
            }
            post={state.quotedPost}
            variant="composer"
          />
        </Wrapper>
      ) : null}
    </Suspense>
  );
};

export default ComposerPreviews;
