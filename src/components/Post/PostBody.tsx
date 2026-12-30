import {
  lazy,
  type MouseEvent,
  memo,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import OnchainGmCard from "@/components/OnchainGm/LazyOnchainGmCard";
import {
  OnchainGmSuppressionProvider,
  useOnchainGmSuppressedNetworkIds
} from "@/components/OnchainGm/OnchainGmSuppressionContext";
import LazyPollCard from "@/components/Post/Poll/LazyPollCard";
import Quote from "@/components/Shared/Embed/Quote";
import MediaCredit from "@/components/Shared/MediaCredit";
import Attachments from "@/components/Shared/Post/Attachments";
import EmbedPlayer from "@/components/Shared/Post/EmbedPlayer";
import { useFeedItemEstimateTier } from "@/components/Shared/Post/feedItemEstimateContext";
import { useFeedTranslatePostId } from "@/components/Shared/Post/feedTranslateScopeContext";
import LazyVideo from "@/components/Shared/Post/LazyVideo";
import LinkPreviewCardSkeleton from "@/components/Shared/Post/LinkPreviewCardSkeleton";
import Skeleton from "@/components/Shared/Skeleton";
import TokenizedStockPostEmbed from "@/components/Shared/TokenizedStock/TokenizedStockPostEmbed";
import {
  COMPOSER_QUOTED_ATTACHMENT_SHELL_CLASS,
  FEED_LINK_PREVIEW_SHELL_CLASS
} from "@/data/constants";
import { shouldTruncateFeedPostBody } from "@/data/feedItemSizeEstimate";
import getPostData from "@/helpers//getPostData";
import { isRepost } from "@/helpers//postHelpers";
import cn from "@/helpers/cn";
import { parseEmbedPlayerFromUrl } from "@/helpers/embedPlayer";
import { firstScreenModule } from "@/helpers/firstScreenModules";
import getAccount from "@/helpers/getAccount";
import {
  FOCUS_RING_CLASS,
  TOUCH_TARGET_EXPAND_WIDE_CLASS
} from "@/helpers/interactionStyles";
import { withoutPreviewLink } from "@/helpers/isSameLinkAsPreview";
import { optionalImport } from "@/helpers/lazyWithRetry";
import {
  markdownToPlainText,
  truncatePlainTextForShare
} from "@/helpers/markdownToPlainText";
import { parseOnchainGmCommand } from "@/helpers/onchainGm/parseOnchainGmCommand";
import { postHasPollAction } from "@/helpers/pollActionDetect";
import type { FeedMediaFrameDensity } from "@/helpers/resolveFeedMediaFrame";
import { resolvePostLinkPreviewUrl } from "@/helpers/resolvePostLinkPreviewUrl";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { WELL_SHIMMER_CLASS } from "@/helpers/surfaceLayers";
import resolveTranslationContext from "@/helpers/translate/resolveTranslationContext";
import useLazyLivepeerSrc from "@/hooks/useLazyLivepeerSrc";
import { useLocale } from "@/hooks/useLocale";
import { useOverflowsClamp } from "@/hooks/useOverflowsClamp";
import { useHasTokenizedStockCard } from "@/hooks/useTokenizedStock";
import type { AnyPostFragment } from "@/indexer/generated";
import type { TranslateControlVariant } from "./PostTranslateControl";
import PostTranslatedMarkup from "./PostTranslatedMarkup";

const EmbedPreviewCard = lazy(() =>
  optionalImport(() => import("@/components/Shared/Post/EmbedPreviewCard"))
);
const LinkPreviewCard = lazy(() =>
  firstScreenModule("LinkPreviewCard", () =>
    optionalImport(() => import("@/components/Shared/Post/LinkPreviewCard"))
  )
);
const MintPreviewCard = lazy(() =>
  optionalImport(() => import("@/components/Shared/Post/MintPreviewCard"))
);
const TransactionPreviewCard = lazy(() =>
  optionalImport(
    () => import("@/components/Shared/Post/TransactionPreviewCard")
  )
);

/**
 * Mint and transaction cards: one `px-3 py-2.5` row around a 40px badge plus
 * a 1px frame (62px). The feed variant clamps to the link-preview shell.
 */
const PreviewCardShell = ({ className }: { className?: string }) => (
  <div
    aria-hidden
    className={cn(
      cn("mt-3 min-h-[3.875rem] w-full rounded-card", WELL_SHIMMER_CLASS),
      className
    )}
  />
);

/** EmbedPreviewCard: host row over a 16:9 frame (at least 200px tall). */
const EmbedPreviewShell = () => (
  <div
    aria-hidden
    className="mt-3 overflow-hidden rounded-card border border-border-default"
  >
    <div className="flex items-center gap-2 border-border-default border-b px-3 py-2">
      <span className="text-xs">
        <Skeleton className="inline-block h-[0.75em] w-12 rounded align-middle" />
      </span>
      <span className="text-sm">
        <Skeleton className="inline-block h-[0.75em] w-28 rounded align-middle" />
      </span>
    </div>
    <div
      className={cn("aspect-video min-h-[12.5rem] w-full", WELL_SHIMMER_CLASS)}
    />
  </div>
);

export interface PostBodyProps {
  contentClassName?: string;
  disableTranslation?: boolean;
  hideAttachments?: boolean;
  interactiveLinks?: boolean;
  mediaDensity?: FeedMediaFrameDensity;
  post: AnyPostFragment;
  quoted?: boolean;
  /**
   * When false the caller renders the media credit itself, e.g. inline with the
   * post timestamp row instead of as its own line under the attachments.
   */
  renderMediaCredit?: boolean;
  showMore?: boolean;
  translateControlVariant?: TranslateControlVariant;
  translateImmediate?: boolean;
  variant?: "composer" | "default";
}

const PostBody = ({
  contentClassName = "",
  disableTranslation = false,
  hideAttachments = false,
  interactiveLinks = true,
  mediaDensity,
  post,
  quoted = false,
  renderMediaCredit = true,
  showMore = false,
  translateControlVariant = "default",
  translateImmediate = false,
  variant = "default"
}: PostBodyProps) => {
  const { t } = useLocale();
  const suppressedOnchainGmNetworkIds = useOnchainGmSuppressedNetworkIds();
  const isFeedPost = useFeedTranslatePostId() !== null;
  const feedItemEstimateTier = useFeedItemEstimateTier();
  const [isBodyExpanded, setIsBodyExpanded] = useState(false);
  const targetPost = isRepost(post) ? post.repostOf : post;
  const targetPostId = targetPost?.id;
  // A short reply only has a meaning next to what it answers, so the quoted (or
  // replied-to) post's own text travels with the translation request.
  const translationContext = useMemo(
    () => resolveTranslationContext(targetPost?.quoteOf, targetPost?.commentOn),
    [targetPost?.quoteOf, targetPost?.commentOn]
  );

  useEffect(() => {
    setIsBodyExpanded(false);
  }, [targetPostId]);

  const isQuoteCard = quoted && variant !== "composer";
  const quoteRef = useRef<HTMLDivElement>(null);
  const quoteOverflows = useOverflowsClamp(
    quoteRef,
    ".markup",
    isQuoteCard && !isBodyExpanded
  );

  const metadata = targetPost?.metadata;
  const postData = useMemo(
    () => (metadata ? getPostData(metadata) : null),
    [metadata]
  );

  const filteredContent = postData?.content || "";
  const filteredAttachments = postData?.attachments || [];
  const filteredAsset = postData?.asset;
  const showLive = metadata?.__typename === "LivestreamMetadata";
  const livestreamSrc = useLazyLivepeerSrc(
    showLive && metadata?.__typename === "LivestreamMetadata"
      ? metadata.liveUrl || metadata.playbackUrl
      : null
  );
  const parsedOnchainGmCommand = useMemo(
    () => parseOnchainGmCommand(filteredContent),
    [filteredContent]
  );
  const articleTitle =
    metadata?.__typename === "ArticleMetadata" && postData?.title
      ? postData.title
      : null;
  const mintLink =
    metadata?.__typename === "MintMetadata" &&
    "mintLink" in metadata &&
    typeof metadata.mintLink === "string"
      ? metadata.mintLink
      : null;
  const embedUrl =
    metadata?.__typename === "EmbedMetadata" &&
    "embed" in metadata &&
    typeof metadata.embed === "string"
      ? metadata.embed
      : null;
  const transactionMeta =
    metadata?.__typename === "TransactionMetadata" &&
    "txHash" in metadata &&
    typeof metadata.txHash === "string"
      ? {
          chainId: Number(metadata.chainId),
          txHash: metadata.txHash,
          type: metadata.type
        }
      : null;
  const linkPreviewUrl = useMemo(
    () => (targetPost ? resolvePostLinkPreviewUrl(targetPost) : null),
    [targetPost]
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
  const displayContent = filteredContent;
  const isComposerPreview = variant === "composer";
  const hasTokenizedStockCard = useHasTokenizedStockCard(
    !isComposerPreview && !quoted && displayContent ? displayContent : "",
    // The preview stays in place while a cashtag is confirmed; only a
    // confirmed chart replaces it (see the hook).
    { pendingCountsAsStock: false }
  );

  if (!targetPost) {
    return null;
  }

  const authorInfo = getAccount(targetPost.author);
  const attachmentDensity: FeedMediaFrameDensity = quoted
    ? (mediaDensity ?? "quoted")
    : "feed";
  const isCompactQuotedMedia = attachmentDensity !== "feed";
  const isQuoteTruncated = isQuoteCard && quoteOverflows;
  const showAttachments =
    filteredAttachments.length > 0 || Boolean(filteredAsset);
  const useFeedLikePreviewShell = isFeedPost || isComposerPreview || quoted;
  const keepInlineEmphasis = !isFeedPost && !quoted && !isComposerPreview;
  // Never inside a quote or a quoted preview: the composer shows the card for
  // the draft itself (`ComposerPreviews`), so a quoted cashtag would stack a
  // second chart on top of it.
  const shouldShowStockCashtagCard =
    !isComposerPreview && !quoted && Boolean(displayContent);
  // A stock card replaces the link preview. The article URL must stay in the
  // text, or both the card and the line disappear.
  const visibleLinkPreviewUrl = hasTokenizedStockCard ? null : linkPreviewUrl;
  const canTruncate =
    showMore &&
    shouldTruncateFeedPostBody(
      withoutPreviewLink(displayContent, visibleLinkPreviewUrl),
      feedItemEstimateTier ?? "desktop"
    );
  const isBodyClamped = canTruncate && !isBodyExpanded;
  const embedPlayer = visibleLinkPreviewUrl
    ? parseEmbedPlayerFromUrl(
        visibleLinkPreviewUrl,
        typeof window === "undefined" ? "hey.xyz" : window.location.hostname
      )
    : null;

  const isFeedLinkPreview = isFeedPost && !quoted && !isComposerPreview;

  const handleToggleBodyExpanded = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    stopEventPropagation(event);
    setIsBodyExpanded((current) => !current);
  };

  const showMoreLink =
    canTruncate || isQuoteTruncated ? (
      <div className="post-show-more mt-0.5 mb-1 flex">
        <button
          aria-expanded={isBodyExpanded}
          className={cn(
            "relative z-raised rounded-control font-medium text-brand-text text-sm transition-colors duration-150 ease-standard hover:underline",
            TOUCH_TARGET_EXPAND_WIDE_CLASS,
            FOCUS_RING_CLASS
          )}
          onClick={handleToggleBodyExpanded}
          type="button"
        >
          {isBodyExpanded ? t("post.showLess") : t("post.showMore")}
        </button>
      </div>
    ) : null;
  const isDocumentHeading = !isFeedPost && translateControlVariant === "detail";
  const plainDocumentHeading =
    isDocumentHeading && !articleTitle
      ? truncatePlainTextForShare(markdownToPlainText(filteredContent), 110)
      : "";

  return (
    <>
      {plainDocumentHeading ? (
        <h1 className="sr-only">{plainDocumentHeading}</h1>
      ) : null}
      {displayContent ? (
        <div ref={quoteRef}>
          <PostTranslatedMarkup
            afterMarkup={showMoreLink}
            articleTitle={articleTitle}
            content={displayContent}
            contentClassName={contentClassName}
            disableTranslation={disableTranslation}
            documentHeading={isDocumentHeading}
            immediate={translateImmediate}
            interactiveLinks={interactiveLinks}
            keepInlineEmphasis={keepInlineEmphasis}
            lineClampClassName={
              isQuoteCard
                ? isBodyExpanded
                  ? undefined
                  : cn(
                      "max-h-[3lh] overflow-hidden",
                      quoteOverflows &&
                        "[mask-image:linear-gradient(to_bottom,black_60%,transparent_100%)]"
                    )
                : isBodyClamped
                  ? "max-h-[7lh] overflow-hidden [mask-image:linear-gradient(to_bottom,black_82%,transparent_100%)]"
                  : undefined
            }
            linkPreviewUrl={visibleLinkPreviewUrl}
            mentions={targetPost.mentions}
            postId={targetPost.id}
            relaxShellHeightLock={isBodyExpanded}
            reserveShowMoreRow={isFeedPost && showMore && isBodyClamped}
            translateControlVariant={
              quoted
                ? translateControlVariant
                : isFeedPost
                  ? "feed"
                  : translateControlVariant
            }
            translationContext={translationContext}
            truncateToFiveLines={isBodyClamped}
          />
        </div>
      ) : articleTitle ? (
        isDocumentHeading ? (
          <h1 className="mb-2 font-semibold text-base text-text-primary leading-snug sm:text-lg">
            {articleTitle}
          </h1>
        ) : (
          <h2 className="mb-2 font-semibold text-base text-text-primary leading-snug sm:text-lg">
            {articleTitle}
          </h2>
        )
      ) : null}
      {hideAttachments ? null : (
        <>
          {onchainGmCommand ? (
            <OnchainGmCard
              className={cn(displayContent && "mt-3", "w-full")}
              networkId={onchainGmCommand.networkId}
            />
          ) : null}
          {postHasPollAction(targetPost) ? (
            <LazyPollCard
              className={cn(displayContent && "mt-3", "w-full")}
              post={targetPost}
            />
          ) : null}
          {showAttachments ? (
            <div
              className={cn(
                isComposerPreview && COMPOSER_QUOTED_ATTACHMENT_SHELL_CLASS
              )}
            >
              <Attachments
                asset={filteredAsset}
                attachments={filteredAttachments}
                density={attachmentDensity}
                post={post}
              />
              {renderMediaCredit &&
              !isFeedPost &&
              !quoted &&
              !isComposerPreview ? (
                <MediaCredit
                  name={authorInfo.name}
                  username={authorInfo.username}
                />
              ) : null}
            </div>
          ) : null}
          {shouldShowStockCashtagCard ? (
            <TokenizedStockPostEmbed content={displayContent} />
          ) : null}
          {mintLink ? (
            <Suspense
              fallback={
                <PreviewCardShell
                  className={cn(
                    useFeedLikePreviewShell && FEED_LINK_PREVIEW_SHELL_CLASS
                  )}
                />
              }
            >
              <MintPreviewCard
                className={cn(
                  useFeedLikePreviewShell && FEED_LINK_PREVIEW_SHELL_CLASS
                )}
                url={mintLink}
              />
            </Suspense>
          ) : null}
          {embedUrl ? (
            <Suspense fallback={<EmbedPreviewShell />}>
              <EmbedPreviewCard url={embedUrl} />
            </Suspense>
          ) : null}
          {transactionMeta ? (
            <Suspense
              fallback={
                <PreviewCardShell
                  className={cn(
                    useFeedLikePreviewShell && FEED_LINK_PREVIEW_SHELL_CLASS
                  )}
                />
              }
            >
              <TransactionPreviewCard
                chainId={transactionMeta.chainId}
                className={cn(
                  useFeedLikePreviewShell && FEED_LINK_PREVIEW_SHELL_CLASS
                )}
                txHash={transactionMeta.txHash}
                type={transactionMeta.type}
              />
            </Suspense>
          ) : null}
          {embedPlayer ? (
            <EmbedPlayer player={embedPlayer} />
          ) : visibleLinkPreviewUrl ? (
            <Suspense
              fallback={<LinkPreviewCardSkeleton url={visibleLinkPreviewUrl} />}
            >
              <LinkPreviewCard
                canClaimLcp={isFeedLinkPreview && !showAttachments}
                eager={isFeedLinkPreview}
                url={visibleLinkPreviewUrl}
              />
            </Suspense>
          ) : null}
          {showLive && metadata?.__typename === "LivestreamMetadata" ? (
            <div
              className={cn(
                "mt-3 overflow-hidden",
                isCompactQuotedMedia &&
                  (attachmentDensity === "quotedNested"
                    ? "max-h-[17.5rem]"
                    : "max-h-[25rem]"),
                isComposerPreview && COMPOSER_QUOTED_ATTACHMENT_SHELL_CLASS
              )}
            >
              {livestreamSrc?.length ? (
                <LazyVideo src={livestreamSrc} />
              ) : (
                <div className="flex aspect-video w-full items-center justify-center overflow-hidden rounded-card bg-black">
                  <span className="size-8 animate-pulse rounded-full bg-white/20" />
                </div>
              )}
            </div>
          ) : null}
          {targetPost.quoteOf ? (
            <OnchainGmSuppressionProvider
              networkId={onchainGmCommand?.networkId}
            >
              <Quote
                compactMedia={showAttachments || showLive}
                post={targetPost.quoteOf}
              />
            </OnchainGmSuppressionProvider>
          ) : null}
        </>
      )}
    </>
  );
};

export default memo(PostBody);
