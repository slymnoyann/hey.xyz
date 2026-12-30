import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import Skeleton from "@/components/Shared/Skeleton";
import Image from "@/components/Shared/UI/Image";
import cn from "@/helpers/cn";
import {
  peekConvertedImageSrc,
  resolveBrowserDisplayableImageSrc
} from "@/helpers/convertHeicImage";
import type { GifVideoSources } from "@/helpers/gifVideo";
import {
  isBrowserImageCached,
  isBrowserImageDecodeFailed
} from "@/helpers/isBrowserImageCached";
import { shouldAttemptHeicConversion } from "@/helpers/isHeicImage";
import { readImagePixelSize } from "@/helpers/readImagePixelSize";
import { isServerViewOnScreen } from "@/helpers/serverViewLayer";
import { wasShimmerImagePainted } from "@/helpers/shimmerPaintedImages";
import { isPageSettled, whenPageSettled } from "@/helpers/whenPageSettled";
import { useIsHydrating } from "@/hooks/useIsHydrating";
import MediaErrorFallback from "./MediaErrorFallback";

interface AttachmentImageTileProps {
  alt: string;
  aspectHeight?: number;
  aspectWidth?: number;
  className?: string;
  decoding?: "async" | "auto" | "sync";
  /**
   * Hold the download until the first page view has painted (see
   * whenPageSettled). For heavy media that is not the page's main content.
   */
  deferUntilPageSettled?: boolean;
  /** Original asset URI when the optimized feed URL fails. */
  fallbackSrc?: string;
  fetchPriority?: "auto" | "high" | "low";
  /** MP4 rendition of an animated GIF; renders a looping video instead. */
  gifVideo?: GifVideoSources | null;
  height?: number;
  layoutReserveAspect?: boolean;
  loading?: "eager" | "lazy";
  objectFit?: "contain" | "cover";
  onClick?: () => void;
  onError?: (event: { currentTarget: HTMLImageElement }) => void;
  onNaturalSize?: (size: { height: number; width: number }) => void;
  /** Tiny LQIP / still used for early paint and blur backdrop. */
  placeholderSrc?: string;
  priority?: boolean;
  showBlurBackdrop?: boolean;
  sizes?: string;
  src: string;
  srcSet?: string;
  width?: number;
}

const AttachmentImageTile = ({
  alt,
  aspectHeight = 300,
  aspectWidth = 520,
  className,
  decoding = "async",
  deferUntilPageSettled = false,
  fallbackSrc,
  fetchPriority,
  gifVideo,
  height,
  layoutReserveAspect = false,
  loading = "eager",
  objectFit = "contain",
  onClick,
  onError,
  onNaturalSize,
  placeholderSrc,
  priority = false,
  showBlurBackdrop = true,
  sizes,
  src,
  srcSet,
  width
}: AttachmentImageTileProps) => {
  // While hydrating server markup every initial value is the server's: the
  // browser may already hold the server <img>'s bytes, and reading that here
  // would render another tree than the one in the HTML. The layout effect
  // below re-reads the cache before paint, as on every other mount.
  const isHydrating = useIsHydrating();
  // Feed→detail remounts this tile; skip skeleton/fade when bytes are warm.
  const [isLoaded, setIsLoaded] = useState(() =>
    gifVideo || isHydrating
      ? false
      : isBrowserImageCached(peekConvertedImageSrc(src) ?? src)
  );
  // Bytes already decoded (the post shimmer painted this image a moment ago):
  // size the image by its natural ratio like the shimmer does, instead of an
  // aspect-ratio box. The box rounded ~0.4px taller, and that larger final
  // image registered as a new, later LCP candidate than the shimmer's. With
  // the natural size known at mount there is nothing to reserve.
  const [useNaturalBox] = useState(
    () =>
      layoutReserveAspect &&
      !gifVideo &&
      !isHydrating &&
      // The server's copy reserves the ratio; a different box here moved the
      // picture by a pixel at the takeover and counted as a new, later LCP.
      !isServerViewOnScreen() &&
      (isLoaded || wasShimmerImagePainted(src, srcSet))
  );
  const [hasError, setHasError] = useState(false);
  const [isGateOpen, setIsGateOpen] = useState(
    () => !deferUntilPageSettled || (!isHydrating && isPageSettled())
  );
  const [isGifVideoFailed, setIsGifVideoFailed] = useState(false);
  const hasReportedVideoSizeRef = useRef(false);
  const [recoveredSrc, setRecoveredSrc] = useState(() =>
    isHydrating ? undefined : peekConvertedImageSrc(src)
  );
  const [isNearViewport, setIsNearViewport] = useState(() => priority);
  const rootRef = useRef<HTMLDivElement>(null);
  const hasRetriedFallbackRef = useRef(false);
  const hasTriedHeicRef = useRef(false);
  const reportedNaturalSrcRef = useRef<string | null>(null);

  const reportNaturalSize = useCallback(
    (node: HTMLImageElement) => {
      if (
        !onNaturalSize ||
        reportedNaturalSrcRef.current === src ||
        !node.naturalWidth ||
        !node.naturalHeight
      ) {
        return;
      }

      reportedNaturalSrcRef.current = src;
      onNaturalSize(readImagePixelSize(node));
    },
    [onNaturalSize, src]
  );

  const markLoaded = useCallback(
    (node?: HTMLImageElement | null) => {
      setIsLoaded(true);
      setHasError(false);
      if (node) {
        reportNaturalSize(node);
      }
    },
    [reportNaturalSize, src]
  );

  useLayoutEffect(() => {
    hasRetriedFallbackRef.current = false;
    hasTriedHeicRef.current = false;
    reportedNaturalSrcRef.current = null;

    // The video path has its own load/error handling and never probes images.
    if (gifVideo) {
      setIsLoaded(false);
      hasReportedVideoSizeRef.current = false;
      return;
    }

    const recoverFrom = fallbackSrc ?? src;
    const recovered =
      peekConvertedImageSrc(src) ?? peekConvertedImageSrc(recoverFrom);
    setRecoveredSrc(recovered);

    if (isBrowserImageCached(recovered ?? src)) {
      // Probe decoded bytes so Attachments can hug aspect on cache remounts
      // (DOM onLoad often skipped; markLoaded() without a node skipped measure).
      const probe = new window.Image();
      probe.src = recovered ?? src;
      markLoaded(probe.naturalWidth > 0 ? probe : undefined);
      return;
    }

    setIsLoaded(false);
    setHasError(false);

    // Feed→detail remounts skip img `error` when HEIC is already a failed
    // cache entry — convert immediately so the native broken+alt chrome
    // never paints on the full post.
    if (
      !recovered &&
      shouldAttemptHeicConversion(recoverFrom) &&
      isBrowserImageDecodeFailed(src)
    ) {
      hasTriedHeicRef.current = true;
      void resolveBrowserDisplayableImageSrc(recoverFrom).then(
        (displayable) => {
          if (displayable) {
            setRecoveredSrc(displayable);
            setHasError(false);
            return;
          }

          setHasError(true);
        }
      );
    }
  }, [fallbackSrc, gifVideo, markLoaded, src]);

  useEffect(() => {
    if (!showBlurBackdrop || priority || isNearViewport) {
      return;
    }

    const node = rootRef.current;

    if (!node || typeof IntersectionObserver === "undefined") {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { root: node.closest(".main-scroll-column"), rootMargin: "400px 0px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [isNearViewport, priority, showBlurBackdrop]);

  useEffect(() => {
    if (isGateOpen) {
      return;
    }

    let cancelled = false;

    void whenPageSettled().then(() => {
      if (!cancelled) {
        setIsGateOpen(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isGateOpen]);

  const handleLoad = useCallback(
    (event?: { currentTarget: HTMLImageElement }) => {
      markLoaded(event?.currentTarget);
    },
    [markLoaded]
  );

  const handleError = useCallback(
    (event: { currentTarget: HTMLImageElement }) => {
      onError?.(event);

      const node = event.currentTarget;
      if (node.complete && node.naturalWidth > 0) {
        markLoaded(node);
        return;
      }

      // Image swaps to fallbackSrc on the first failure — keep the tile mounted.
      if (
        fallbackSrc &&
        fallbackSrc !== src &&
        !hasRetriedFallbackRef.current
      ) {
        hasRetriedFallbackRef.current = true;
        setIsLoaded(false);
        return;
      }

      if (!hasTriedHeicRef.current) {
        hasTriedHeicRef.current = true;
        const recoverFrom = fallbackSrc ?? src;
        void resolveBrowserDisplayableImageSrc(recoverFrom).then(
          (displayable) => {
            if (displayable) {
              setRecoveredSrc(displayable);
              setHasError(false);
              setIsLoaded(false);
              return;
            }

            setHasError(true);
          }
        );
        return;
      }

      setHasError(true);
    },
    [fallbackSrc, markLoaded, onError, src]
  );

  const handleImageRef = useCallback(
    (node: HTMLImageElement | null) => {
      // Cache hits often skip `onLoad`; sync from the decoded element.
      if (node?.complete && node.naturalWidth > 0) {
        markLoaded(node);
      }
    },
    [markLoaded]
  );

  const imageWidth = width ?? aspectWidth;
  const imageHeight = height ?? aspectHeight;
  const blurSrc = placeholderSrc || src;
  // A GIF "blur" would download the whole animated file, which is exactly what
  // the MP4 rendition exists to avoid.
  const canShowBlur =
    showBlurBackdrop && !gifVideo && isNearViewport && Boolean(blurSrc);

  return (
    <div
      className={cn(
        "relative isolate h-full min-h-0 w-full overflow-hidden",
        layoutReserveAspect && "max-h-[400px] w-full",
        className,
        // Clip to the image itself, exactly like the shimmer's wrapper: Chrome
        // measures the image through this clip, and the taller frame let it
        // measure a whole pixel more than the shimmer's paint.
        useNaturalBox && "h-auto"
      )}
      ref={rootRef}
      style={
        layoutReserveAspect && !useNaturalBox
          ? { aspectRatio: `${aspectWidth} / ${aspectHeight}` }
          : undefined
      }
    >
      {hasError ? (
        <MediaErrorFallback />
      ) : isGateOpen ? (
        <>
          {isLoaded ? null : (
            <Skeleton className="absolute inset-0 h-full w-full rounded-none" />
          )}
          {placeholderSrc && !isLoaded ? (
            <img
              alt=""
              aria-hidden
              className="absolute inset-0 h-full w-full scale-105 object-cover"
              decoding="async"
              height={imageHeight}
              loading={priority ? "eager" : "lazy"}
              src={placeholderSrc}
              width={imageWidth}
            />
          ) : null}
          {canShowBlur ? (
            <img
              alt=""
              aria-hidden
              className={cn(
                "feed-attachment-blur-backdrop pointer-events-none absolute inset-0 h-full w-full scale-[1.4] object-cover blur-3xl brightness-[0.9] saturate-150 transition-opacity duration-300",
                isLoaded ? "opacity-100" : "opacity-0"
              )}
              decoding="async"
              height={imageHeight}
              loading="lazy"
              src={blurSrc}
              width={imageWidth}
            />
          ) : null}
          {gifVideo && !isGifVideoFailed ? (
            <video
              aria-label={alt}
              autoPlay
              className={cn(
                "relative z-local block h-full max-h-none min-h-0 w-full cursor-pointer",
                objectFit === "cover" ? "object-cover" : "object-contain",
                // The poster frame may show before the video itself can play.
                !isLoaded && "bg-transparent"
              )}
              height={imageHeight}
              loop
              muted
              onCanPlay={(event) => {
                setIsLoaded(true);

                const { videoHeight, videoWidth } = event.currentTarget;

                if (
                  !hasReportedVideoSizeRef.current &&
                  videoWidth &&
                  videoHeight
                ) {
                  hasReportedVideoSizeRef.current = true;
                  onNaturalSize?.({ height: videoHeight, width: videoWidth });
                }
              }}
              onClick={onClick}
              onError={() => {
                setIsGifVideoFailed(true);
                setIsLoaded(false);
              }}
              playsInline
              poster={gifVideo.poster}
              preload={priority || loading === "eager" ? "auto" : "metadata"}
              src={gifVideo.mp4}
              width={imageWidth}
            />
          ) : (
            <Image
              alt={alt}
              className={cn(
                "relative z-local block min-h-0 w-full cursor-pointer",
                useNaturalBox ? "h-auto max-h-[400px]" : "h-full max-h-none",
                objectFit === "cover" ? "object-cover" : "object-contain",
                !(priority || useNaturalBox) &&
                  "transition-opacity duration-200 ease-standard",
                !isLoaded && "opacity-0"
              )}
              decoding={decoding}
              fallbackSrc={recoveredSrc ? undefined : fallbackSrc}
              fetchPriority={fetchPriority ?? (priority ? "high" : undefined)}
              height={imageHeight}
              loading={loading}
              onClick={onClick}
              onError={handleError}
              onLoad={handleLoad}
              // Already painted by the shimmer: no fade-in. The fade ran on a
              // composited layer, which delayed the paint and measured the
              // image a pixel larger (a new, later LCP).
              priority={priority || useNaturalBox}
              ref={handleImageRef}
              sizes={recoveredSrc ? undefined : sizes}
              src={recoveredSrc ?? src}
              srcSet={recoveredSrc ? undefined : srcSet}
              width={imageWidth}
            />
          )}
        </>
      ) : (
        <Skeleton className="absolute inset-0 h-full w-full rounded-none" />
      )}
    </div>
  );
};

export default memo(AttachmentImageTile);
