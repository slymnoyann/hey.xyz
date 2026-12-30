import type { VideoSrc } from "@livepeer/react";
import {
  lazy,
  type MouseEvent,
  memo,
  type PointerEvent,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import AttachmentImageTile from "@/components/Shared/Post/AttachmentImageTile";
import GifBadge from "@/components/Shared/Post/GifBadge";
import Skeleton from "@/components/Shared/Skeleton";
import { useActiveScrollContainerRef } from "@/context/DetailOverlayScrollRefContext";
import { TRANSFORMS } from "@/data/constants";
import imageKit from "@/helpers//imageKit";
import {
  ATTACHMENT_MEDIA_SHELL_CLASS,
  ATTACHMENT_MOSAIC_CELL_RADIUS_CLASS,
  ATTACHMENT_MOSAIC_GAP_CLASS,
  getAttachmentCellAspect,
  getAttachmentCellClass,
  getAttachmentGridClass
} from "@/helpers/attachmentGridLayout";
import cn from "@/helpers/cn";
import {
  readFeedAttachmentNaturalSize,
  writeFeedAttachmentNaturalSize
} from "@/helpers/feedAttachmentNaturalSizeCache";
import { canResizeFeedFrameBelowFold } from "@/helpers/feedHeightAnchor";
import {
  claimFeedEagerImageSlot,
  claimFeedLcpImage,
  FEED_LCP_DESKTOP_COLUMN_PX,
  FEED_LCP_IMAGE_SIZES,
  preloadFeedAttachmentLcpImage,
  preloadFeedLcpImage,
  resolveFeedLcpPreload
} from "@/helpers/feedLcpImage";
import {
  getFeedAttachmentImageSrc,
  getFeedAttachmentLqipSrc,
  getFeedGifDisplayUri,
  isGifAttachmentUri
} from "@/helpers/feedMediaUrl";
import { getGifVideoSources } from "@/helpers/gifVideo";
import { hapticSelection } from "@/helpers/haptics";
import { optionalImport } from "@/helpers/lazyWithRetry";
import {
  getPostLightboxMediaItems,
  getTargetPostForLightbox,
  postHasLightboxVideo
} from "@/helpers/mediaLightbox/getPostLightboxMediaItems";
import { prefetchReelsMediaLightbox } from "@/helpers/mediaLightbox/prefetchReelsMediaLightbox";
import { setReelsImageHandoff } from "@/helpers/mediaLightbox/reelsImageHandoff";
import {
  type ActivateVideoPayload,
  captureMediaLightboxOrigin,
  type MediaLightboxOpenOrigin
} from "@/helpers/mediaLightbox/reelsOpenTransition";
import { setReelsPlaybackHandoff } from "@/helpers/mediaLightbox/reelsPlaybackHandoff";
import {
  MOBILE_MAX_WIDTH_QUERY,
  resolveFeedViewportTier,
  TABLET_MAX_WIDTH_QUERY
} from "@/helpers/mobileFeedPerformance";
import {
  type FeedMediaFrameDensity,
  getFeedMediaFrameFillClass,
  getFeedMediaFrameStyle,
  isQuotedMediaDensity,
  resolveFeedMediaFrame
} from "@/helpers/resolveFeedMediaFrame";
import { sanitizeMediaDimension } from "@/helpers/sanitizeMediaDimension";
import { readServerMediaQuery } from "@/helpers/ssr/serverMediaQueries";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { SURFACE_WELL_FRAMED_CLASS } from "@/helpers/surfaceLayers";
import useDeferredHoverPrefetch from "@/hooks/useDeferredHoverPrefetch";
import useFeedViewportTier from "@/hooks/useFeedViewportTier";
import useHideHeyVisibleLcpStandIns from "@/hooks/useHideHeyVisibleLcpStandIns";
import { useIsHydrating } from "@/hooks/useIsHydrating";
import useLazyLivepeerSrc from "@/hooks/useLazyLivepeerSrc";
import { useLocale } from "@/hooks/useLocale";
import type { AnyPostFragment } from "@/indexer/generated";
import { mediaLightboxStore } from "@/store/non-persisted/useMediaLightboxStore";
import type { AttachmentData, MetadataAsset } from "@/types/misc";
import { useFeedTranslatePostId } from "./feedTranslateScopeContext";
import LazyVideo from "./LazyVideo";

const Audio = lazy(() =>
  optionalImport(() => import("@/components/Shared/Audio"))
);
const LightBox = lazy(() =>
  optionalImport(() => import("@/components/Shared/UI/LightBox"))
);

const MOSAIC_TAP_MOVE_PX = 12;

/**
 * Sync matchMedia, so the first paint does not wait on useMediaQuery's first
 * frame. While rendering on the server or hydrating server markup it reads
 * the recorded answers instead (helpers/ssr/serverMediaQueries): the server
 * used to fall back to the desktop tier without recording it, and a mobile
 * server render then drew desktop-sized frames.
 */
const resolveSyncFeedViewportTier = (isHydrating: boolean) => {
  const matches = (query: string) =>
    isHydrating
      ? readServerMediaQuery(query)
      : window.matchMedia(query).matches;

  return resolveFeedViewportTier({
    isMobile: matches(MOBILE_MAX_WIDTH_QUERY),
    isTablet: matches(TABLET_MAX_WIDTH_QUERY)
  });
};

interface AttachmentsProps {
  asset?: MetadataAsset;
  attachments: AttachmentData[];
  density?: FeedMediaFrameDensity;
  post?: AnyPostFragment;
}

const Attachments = ({
  asset,
  attachments,
  density = "feed",
  post
}: AttachmentsProps) => {
  const { t } = useLocale();
  const feedViewportTier = useFeedViewportTier();
  const feedPostId = useFeedTranslatePostId();
  const isFeedContext = feedPostId !== null;
  const frameRootRef = useRef<HTMLDivElement>(null);
  const activeScrollRef = useActiveScrollContainerRef();
  const isQuotedDensity = isQuotedMediaDensity(density);
  const canOpenReelsLightbox = Boolean(post);
  // Prefer sync matchMedia so the first paint (and LCP URL / frame size) does
  // not wait on useMediaQuery's first false frame.
  const isHydrating = useIsHydrating();
  const syncFeedViewportTier = resolveSyncFeedViewportTier(isHydrating);
  // Same sync tier for feed and detail so frame width/height match 1:1.
  const mediaFrameTier = syncFeedViewportTier;
  const isSyncMobileViewport = syncFeedViewportTier === "mobile";
  // Feed and post detail share the same transform so letterboxing matches.
  const gridImageTransform =
    isSyncMobileViewport || feedViewportTier === "mobile"
      ? TRANSFORMS.ATTACHMENT_FEED_MOBILE
      : TRANSFORMS.ATTACHMENT_FEED;
  const [expandedImageIndex, setExpandedImageIndex] = useState<number>(0);
  const [showLightBox, setShowLightBox] = useState<boolean>(false);
  // Decoded pixels still win on the post page. In the feed, a frame that is
  // already on screen or scrolled past keeps its painted height.
  const [measuredPrimarySize, setMeasuredPrimarySize] = useState<{
    height: number;
    width: number;
  } | null>(null);
  const processedAttachments = attachments.slice(0, 10);
  const assetType = asset?.type;
  // Avoid pulling @livepeer/react/external on image/audio posts.
  const lazyVideoSrc = useLazyLivepeerSrc(
    assetType === "Video" ? asset?.uri : undefined
  );
  const hasImageAttachment =
    processedAttachments.some((attachment) => attachment.type === "Image") ||
    assetType === "Image";

  const imageItems = useMemo(() => {
    if (!hasImageAttachment) {
      return [] as AttachmentData[];
    }

    const imageAttachments = processedAttachments.filter(
      (attachment) => attachment.type === "Image"
    );

    if (asset?.type === "Image" && asset.uri) {
      const hasAsset = imageAttachments.some(
        (attachment) => attachment.uri === asset.uri
      );

      if (!hasAsset) {
        imageAttachments.unshift({
          ...(asset.alt ? { alt: asset.alt } : {}),
          height: asset.height,
          type: "Image",
          uri: asset.uri,
          width: asset.width
        });
      }
    }

    const uniqueByUri = new Map<string, AttachmentData>();

    for (const attachment of imageAttachments) {
      if (!uniqueByUri.has(attachment.uri)) {
        uniqueByUri.set(attachment.uri, attachment);
      }
    }

    return [...uniqueByUri.values()].slice(0, 10);
  }, [asset, hasImageAttachment, processedAttachments]);

  const displayDecision = useMemo(() => {
    if (assetType === "Video") {
      return "displayVideoAsset" as const;
    }

    if (assetType === "Audio") {
      return "displayAudioAsset" as const;
    }

    if (imageItems.length > 0) {
      return imageItems;
    }

    return null;
  }, [assetType, imageItems]);

  const isSingleImage =
    Array.isArray(displayDecision) && displayDecision.length === 1;

  const primaryImageUri = Array.isArray(displayDecision)
    ? displayDecision[0]?.uri
    : undefined;
  const primaryMetadataWidth = sanitizeMediaDimension(
    Array.isArray(displayDecision) ? displayDecision[0]?.width : undefined
  );
  const primaryMetadataHeight = sanitizeMediaDimension(
    Array.isArray(displayDecision) ? displayDecision[0]?.height : undefined
  );
  const hasPrimaryMetadata = Boolean(
    primaryMetadataWidth && primaryMetadataHeight
  );
  const cachedPrimarySize = primaryImageUri
    ? readFeedAttachmentNaturalSize(primaryImageUri)
    : null;
  const hasKnownPrimaryAspect = Boolean(
    measuredPrimarySize || cachedPrimarySize || hasPrimaryMetadata
  );
  const pendingSingleImageAspect =
    isSingleImage &&
    !hasKnownPrimaryAspect &&
    !isGifAttachmentUri(primaryImageUri ?? "");
  // Only clear when the URI actually changes while mounted. Clearing on every
  // mount races the img ref's natural-size report (feed→detail remount) and
  // leaves wrong metadata frames with permanent gray pillarbox bars.
  const previousPrimaryImageUriRef = useRef(primaryImageUri);

  useEffect(() => {
    if (previousPrimaryImageUriRef.current === primaryImageUri) {
      return;
    }

    previousPrimaryImageUriRef.current = primaryImageUri;
    setMeasuredPrimarySize(null);
  }, [primaryImageUri]);

  const imageFrame = useMemo(() => {
    if (!Array.isArray(displayDecision)) {
      return null;
    }

    const primaryImage = displayDecision[0];
    const cachedSize = primaryImage?.uri
      ? readFeedAttachmentNaturalSize(primaryImage.uri)
      : null;

    return resolveFeedMediaFrame({
      density,
      height:
        measuredPrimarySize?.height ??
        cachedSize?.height ??
        primaryImage?.height,
      imageCount: displayDecision.length,
      isFeedSingleImage: isSingleImage,
      mediaType: "image",
      tier: mediaFrameTier,
      width:
        measuredPrimarySize?.width ?? cachedSize?.width ?? primaryImage?.width
    });
  }, [
    density,
    displayDecision,
    isSingleImage,
    measuredPrimarySize,
    mediaFrameTier
  ]);

  const handlePrimaryNaturalSize = useCallback(
    (size: { height: number; width: number }) => {
      if (!isSingleImage) {
        return;
      }

      if (primaryImageUri) {
        writeFeedAttachmentNaturalSize(primaryImageUri, size);
      }

      const adopt = () =>
        setMeasuredPrimarySize((current) => {
          if (
            current &&
            current.width === size.width &&
            current.height === size.height
          ) {
            return current;
          }

          return size;
        });

      // Metadata already sized this frame. Keep that height while the card
      // is on screen. A fallback slot may still adopt the decoded ratio.
      if (isFeedContext && hasPrimaryMetadata) {
        // Measured in the next frame, with the browser's own layout: a cached
        // image reports from its ref in the middle of a commit, where reading
        // the rect forced a full layout (74 ms on a cold profile). Only a frame
        // below the fold resizes, so the frame of delay is never on screen.
        requestAnimationFrame(() => {
          const frameTop = frameRootRef.current?.getBoundingClientRect().top;
          const scrollportBottom =
            activeScrollRef?.current?.getBoundingClientRect().bottom ??
            window.innerHeight;

          if (
            frameTop !== undefined &&
            canResizeFeedFrameBelowFold(frameTop, scrollportBottom)
          ) {
            adopt();
          }
        });
        return;
      }

      adopt();
    },
    [
      activeScrollRef,
      hasPrimaryMetadata,
      isFeedContext,
      isSingleImage,
      primaryImageUri
    ]
  );

  const videoFrame = useMemo(
    () =>
      resolveFeedMediaFrame({
        density,
        height: asset?.height,
        mediaType: "video",
        tier: mediaFrameTier,
        width: asset?.width
      }),
    [asset?.height, asset?.width, density, mediaFrameTier]
  );

  const handlePrefetchReelsLightbox = useCallback(() => {
    if (!post) {
      return;
    }

    prefetchReelsMediaLightbox({
      includeVideo: postHasLightboxVideo(post)
    });
  }, [post]);

  const {
    handlePointerDown: handleReelsPrefetchPointerDown,
    handlePointerEnter: handleReelsPrefetchPointerEnter,
    handlePointerLeave: handleReelsPrefetchPointerLeave
  } = useDeferredHoverPrefetch(handlePrefetchReelsLightbox);

  const handleOpenReelsLightbox = useCallback(
    (mediaIndex: number, origin?: MediaLightboxOpenOrigin | null) => {
      if (!post) {
        return;
      }

      mediaLightboxStore.getState().open({ mediaIndex, origin, post });
    },
    [post]
  );

  const handleOpenAttachmentAtIndex = useCallback(
    (mediaIndex: number, origin?: MediaLightboxOpenOrigin | null) => {
      if (canOpenReelsLightbox) {
        handleOpenReelsLightbox(mediaIndex, origin);
        return;
      }

      setExpandedImageIndex(mediaIndex);
      setShowLightBox(true);
    },
    [canOpenReelsLightbox, handleOpenReelsLightbox]
  );

  const mosaicPointerRef = useRef<{
    cell: HTMLElement;
    opened: boolean;
    pointerId: number;
    x: number;
    y: number;
  } | null>(null);

  const openMosaicCell = useCallback(
    (cell: HTMLElement) => {
      const rawIndex = cell.getAttribute("data-hey-attachment-index");
      const mediaIndex = rawIndex == null ? 0 : Number(rawIndex);

      if (!Number.isFinite(mediaIndex) || mediaIndex < 0) {
        return;
      }

      const image = cell.querySelector("img");
      const posterUrl = image?.currentSrc || image?.src || null;
      const uri = cell.getAttribute("data-hey-attachment-uri");

      if (uri && posterUrl) {
        setReelsImageHandoff(uri, posterUrl);
      }

      hapticSelection();
      handleOpenAttachmentAtIndex(
        mediaIndex,
        captureMediaLightboxOrigin(cell, posterUrl)
      );
    },
    [handleOpenAttachmentAtIndex]
  );

  const handleMosaicPointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (canOpenReelsLightbox) {
        handleReelsPrefetchPointerDown(event);
      }

      if (event.button !== 0) {
        return;
      }

      const cell = (event.target as Element | null)?.closest?.(
        "[data-hey-attachment-index]"
      );

      if (!(cell instanceof HTMLElement)) {
        mosaicPointerRef.current = null;
        return;
      }

      mosaicPointerRef.current = {
        cell,
        opened: false,
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY
      };
    },
    [canOpenReelsLightbox, handleReelsPrefetchPointerDown]
  );

  const handleMosaicPointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const start = mosaicPointerRef.current;

      if (!start || start.pointerId !== event.pointerId || start.opened) {
        return;
      }

      const deltaX = event.clientX - start.x;
      const deltaY = event.clientY - start.y;

      if (deltaX * deltaX + deltaY * deltaY > MOSAIC_TAP_MOVE_PX ** 2) {
        mosaicPointerRef.current = null;
      }
    },
    []
  );

  const handleMosaicPointerUp = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const start = mosaicPointerRef.current;

      if (!start || start.pointerId !== event.pointerId || start.opened) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      start.opened = true;
      openMosaicCell(start.cell);
    },
    [openMosaicCell]
  );

  const handleMosaicPointerCancel = useCallback(() => {
    mosaicPointerRef.current = null;
  }, []);

  const handleMosaicClick = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.stopPropagation();

      const start = mosaicPointerRef.current;

      if (start?.opened) {
        mosaicPointerRef.current = null;
        return;
      }

      mosaicPointerRef.current = null;
      const cell = (event.target as Element | null)?.closest?.(
        "[data-hey-attachment-index]"
      );

      if (!(cell instanceof HTMLElement)) {
        return;
      }

      openMosaicCell(cell);
    },
    [openMosaicCell]
  );

  const handleOpenVideoReelsLightbox = useCallback(
    (payload?: ActivateVideoPayload) => {
      if (!post) {
        return;
      }

      const items = getPostLightboxMediaItems(post);
      const videoIndex = items.findIndex((item) => item.type === "Video");
      const targetPostId = getTargetPostForLightbox(post)?.id;

      if (targetPostId && lazyVideoSrc?.length) {
        setReelsPlaybackHandoff({
          postId: targetPostId,
          src: lazyVideoSrc
        });
      }

      mediaLightboxStore.getState().open({
        mediaIndex: videoIndex >= 0 ? videoIndex : 0,
        origin: payload?.origin,
        post,
        startPlaybackTime: payload?.currentTime
      });
    },
    [lazyVideoSrc, post]
  );

  const isFeedLcpCandidate = useMemo(() => {
    if (
      !isFeedContext ||
      !Array.isArray(displayDecision) ||
      displayDecision.length === 0
    ) {
      return false;
    }

    return claimFeedLcpImage();
  }, [displayDecision, isFeedContext]);

  const isFeedEagerPrimary = useMemo(() => {
    if (
      !isFeedContext ||
      !Array.isArray(displayDecision) ||
      displayDecision.length === 0
    ) {
      return false;
    }

    if (isFeedLcpCandidate) {
      return true;
    }

    return claimFeedEagerImageSlot();
  }, [displayDecision, isFeedContext, isFeedLcpCandidate]);

  // Detail has no feed LCP slot claims — still eager-load the primary for LCP,
  // but keep the same URL / blur / frame chrome as the feed tile.
  const isDetailSurface = !isFeedContext && displayDecision !== null;
  const isDetailPrimaryImage =
    isDetailSurface &&
    Array.isArray(displayDecision) &&
    displayDecision.length > 0;
  const isDetailPrimaryVideo =
    isDetailSurface && displayDecision === "displayVideoAsset";

  useHideHeyVisibleLcpStandIns(isDetailPrimaryImage || isDetailPrimaryVideo);

  const primaryPreloadAttachment =
    (isFeedLcpCandidate || isDetailPrimaryImage) &&
    Array.isArray(displayDecision) &&
    displayDecision[0]
      ? displayDecision[0]
      : null;

  // Sync preload — useEffect would add a frame of LCP resource-load delay.
  // imagesrcset + imagesizes must match the primary <img> so Chrome does not
  // warn and DPR 1/2/3 stay on a single request.
  if (primaryPreloadAttachment) {
    if (isGifAttachmentUri(primaryPreloadAttachment.uri)) {
      preloadFeedLcpImage(
        getFeedAttachmentImageSrc(
          primaryPreloadAttachment.uri,
          gridImageTransform
        )
      );
    } else {
      preloadFeedAttachmentLcpImage(
        getFeedAttachmentImageSrc(
          primaryPreloadAttachment.uri,
          TRANSFORMS.ATTACHMENT_FEED_MOBILE
        ),
        getFeedAttachmentImageSrc(
          primaryPreloadAttachment.uri,
          TRANSFORMS.ATTACHMENT_FEED
        ),
        {
          desktopCssWidthPx:
            imageFrame?.frameWidthPx ?? FEED_LCP_DESKTOP_COLUMN_PX
        }
      );
    }
  }

  const isNarrowPortraitStage =
    isSingleImage &&
    !isQuotedDensity &&
    !pendingSingleImageAspect &&
    mediaFrameTier !== "mobile" &&
    imageFrame != null &&
    !imageFrame.fillsColumn &&
    imageFrame.frameWidthPx < imageFrame.maxWidthPx * 0.65;

  return (
    <div className="mt-3" ref={frameRootRef}>
      {Array.isArray(displayDecision) && imageFrame ? (
        <>
          <div
            className={cn(
              ATTACHMENT_MEDIA_SHELL_CLASS,
              isNarrowPortraitStage
                ? "flex w-full items-center justify-center"
                : getFeedMediaFrameFillClass(imageFrame, mediaFrameTier),
              isQuotedDensity && "min-w-0"
            )}
            onClick={handleMosaicClick}
            onPointerCancel={handleMosaicPointerCancel}
            onPointerDown={handleMosaicPointerDown}
            onPointerEnter={
              canOpenReelsLightbox ? handleReelsPrefetchPointerEnter : undefined
            }
            onPointerLeave={
              canOpenReelsLightbox ? handleReelsPrefetchPointerLeave : undefined
            }
            onPointerMove={handleMosaicPointerMove}
            onPointerUp={handleMosaicPointerUp}
            style={
              isNarrowPortraitStage
                ? { height: `${imageFrame.frameHeightPx}px` }
                : getFeedMediaFrameStyle(imageFrame, mediaFrameTier)
            }
          >
            <div
              className={cn(
                "grid h-full min-h-0",
                isNarrowPortraitStage ? "shrink-0" : "w-full",
                ATTACHMENT_MOSAIC_GAP_CLASS,
                getAttachmentGridClass(displayDecision.length),
                pendingSingleImageAspect && "invisible"
              )}
              style={
                isNarrowPortraitStage
                  ? getFeedMediaFrameStyle(imageFrame, mediaFrameTier)
                  : undefined
              }
            >
              {displayDecision.map((attachment, index) => {
                const count = displayDecision.length;
                const isPrimary = index === 0;
                // Feed-only LCP claim — presentation otherwise matches detail.
                const isLcpCandidate = isFeedLcpCandidate && isPrimary;
                const isEagerPrimary =
                  isPrimary &&
                  (isLcpCandidate ||
                    isFeedEagerPrimary ||
                    isDetailPrimaryImage);
                const cellAspect = getAttachmentCellAspect(
                  count,
                  index,
                  imageFrame.aspectWidth,
                  imageFrame.aspectHeight
                );
                const isGif = isGifAttachmentUri(attachment.uri);
                const gifVideo = isGif
                  ? getGifVideoSources(attachment.uri)
                  : null;
                const desktopSrc = getFeedAttachmentImageSrc(
                  attachment.uri,
                  TRANSFORMS.ATTACHMENT_FEED
                );
                const mobileSrc = getFeedAttachmentImageSrc(
                  attachment.uri,
                  TRANSFORMS.ATTACHMENT_FEED_MOBILE
                );
                // Same display URL on feed and detail (GIF = original URI).
                const imageSrc = getFeedAttachmentImageSrc(
                  attachment.uri,
                  gridImageTransform
                );
                // Always paint the same responsive srcset/sizes the LCP preload
                // uses — claiming LCP only toggles fetchpriority, never the URL.
                const responsivePreload =
                  isPrimary && !isGif
                    ? resolveFeedLcpPreload(mobileSrc, desktopSrc, {
                        desktopCssWidthPx: imageFrame.frameWidthPx
                      })
                    : null;
                const isHighPriorityPrimary =
                  isPrimary && (isLcpCandidate || isDetailPrimaryImage);
                // LCP must be one request: src equals the preload href. A srcset
                // lets the browser pick a different candidate than that href.
                const lcpExactSrc =
                  isLcpCandidate && responsivePreload
                    ? responsivePreload.href
                    : null;
                const placeholderSrc =
                  isLcpCandidate || (isDetailPrimaryImage && isPrimary)
                    ? undefined
                    : getFeedAttachmentLqipSrc(attachment.uri);

                return (
                  <button
                    aria-label={
                      isGif
                        ? `${attachment.alt?.trim() || t("common.attachmentAlt")}. ${t("home.composer.gif")}`
                        : attachment.alt?.trim() || t("common.attachmentAlt")
                    }
                    className={cn(
                      "relative h-full min-h-0 w-full min-w-0 cursor-pointer self-stretch overflow-hidden border-0 bg-transparent p-0 text-left",
                      count > 1 && ATTACHMENT_MOSAIC_CELL_RADIUS_CLASS,
                      getAttachmentCellClass(count, index)
                    )}
                    data-hey-attachment-index={index}
                    data-hey-attachment-uri={attachment.uri}
                    data-hey-lcp-media={
                      isPrimary && (isLcpCandidate || isDetailPrimaryImage)
                        ? ""
                        : undefined
                    }
                    key={attachment.uri}
                    type="button"
                  >
                    <AttachmentImageTile
                      alt={attachment.alt?.trim() || t("common.attachmentAlt")}
                      aspectHeight={cellAspect.aspectHeight}
                      aspectWidth={cellAspect.aspectWidth}
                      decoding={isLcpCandidate ? "sync" : "async"}
                      deferUntilPageSettled={isGif && !isHighPriorityPrimary}
                      fallbackSrc={
                        isGif || imageSrc === attachment.uri
                          ? undefined
                          : attachment.uri
                      }
                      fetchPriority={isHighPriorityPrimary ? "high" : undefined}
                      gifVideo={gifVideo}
                      height={attachment.height}
                      layoutReserveAspect={count === 1}
                      loading={
                        isLcpCandidate || isEagerPrimary ? "eager" : "lazy"
                      }
                      objectFit={isSingleImage ? "contain" : "cover"}
                      onNaturalSize={
                        isPrimary && isSingleImage
                          ? handlePrimaryNaturalSize
                          : undefined
                      }
                      placeholderSrc={placeholderSrc}
                      priority={isHighPriorityPrimary}
                      showBlurBackdrop={false}
                      sizes={
                        lcpExactSrc
                          ? undefined
                          : (responsivePreload?.imagesizes ??
                            (isEagerPrimary ? FEED_LCP_IMAGE_SIZES : undefined))
                      }
                      src={lcpExactSrc ?? responsivePreload?.href ?? imageSrc}
                      srcSet={
                        lcpExactSrc ? undefined : responsivePreload?.imagesrcset
                      }
                      width={attachment.width}
                    />
                    {isGif ? <GifBadge label={t("home.composer.gif")} /> : null}
                  </button>
                );
              })}
            </div>
            {pendingSingleImageAspect ? (
              <Skeleton className="absolute inset-0" />
            ) : null}
          </div>
          {showLightBox && !canOpenReelsLightbox ? (
            <Suspense fallback={null}>
              <LightBox
                images={displayDecision.map((item) =>
                  isGifAttachmentUri(item.uri)
                    ? getFeedGifDisplayUri(item.uri)
                    : imageKit(item.uri, TRANSFORMS.ATTACHMENT)
                )}
                initialIndex={expandedImageIndex}
                onClose={() => {
                  setShowLightBox(false);
                  setExpandedImageIndex(0);
                }}
                show
              />
            </Suspense>
          ) : null}
        </>
      ) : null}
      {displayDecision === "displayVideoAsset" ? (
        <div
          className={cn(
            ATTACHMENT_MEDIA_SHELL_CLASS,
            getFeedMediaFrameFillClass(videoFrame, mediaFrameTier)
          )}
          data-hey-lcp-media={isDetailPrimaryVideo ? "" : undefined}
          onClick={stopEventPropagation}
          onPointerDown={
            canOpenReelsLightbox ? handleReelsPrefetchPointerDown : undefined
          }
          onPointerEnter={
            canOpenReelsLightbox ? handleReelsPrefetchPointerEnter : undefined
          }
          onPointerLeave={
            canOpenReelsLightbox ? handleReelsPrefetchPointerLeave : undefined
          }
          style={getFeedMediaFrameStyle(videoFrame, mediaFrameTier)}
        >
          <LazyVideo
            aspectHeight={videoFrame.aspectHeight}
            aspectWidth={videoFrame.aspectWidth}
            contentUrl={asset?.uri as string}
            onActivate={
              canOpenReelsLightbox ? handleOpenVideoReelsLightbox : undefined
            }
            playInline={isDetailSurface}
            poster={asset?.cover as string}
            previewSrc={asset?.cover ? undefined : (asset?.uri as string)}
            priority={isDetailSurface}
            src={
              lazyVideoSrc?.length
                ? lazyVideoSrc
                : [
                    {
                      src: asset?.uri as string,
                      type: "video"
                    } as VideoSrc
                  ]
            }
          />
        </div>
      ) : null}
      {displayDecision === "displayAudioAsset" ? (
        <Suspense
          fallback={
            <div
              className={cn(
                "h-24 w-full animate-pulse",
                SURFACE_WELL_FRAMED_CLASS
              )}
            />
          }
        >
          <Audio
            artist={asset?.artist}
            poster={asset?.cover as string}
            src={asset?.uri as string}
            title={asset?.title}
          />
        </Suspense>
      ) : null}
    </div>
  );
};

export default memo(Attachments);
