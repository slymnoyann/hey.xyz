import type {
  DetailedHTMLProps,
  ImgHTMLAttributes,
  Ref,
  SyntheticEvent
} from "react";
import { memo, useCallback, useLayoutEffect, useRef, useState } from "react";
import { DEFAULT_AVATAR, PLACEHOLDER_IMAGE } from "@/data/constants";
import cn from "@/helpers/cn";
import {
  peekConvertedImageSrc,
  resolveBrowserDisplayableImageSrc
} from "@/helpers/convertHeicImage";
import {
  isBrowserImageCached,
  isBrowserImageDecodeFailed,
  markBrowserImageDecodeFailed,
  rememberLoadedImage
} from "@/helpers/isBrowserImageCached";
import { shouldAttemptHeicConversion } from "@/helpers/isHeicImage";
import { reportThumbnailFallback } from "@/helpers/thumbnailTelemetry";
import { useIsHydrating } from "@/hooks/useIsHydrating";

interface ImageProps
  extends DetailedHTMLProps<
    ImgHTMLAttributes<HTMLImageElement>,
    HTMLImageElement
  > {
  fallbackSrc?: string;
  priority?: boolean;
  ref?: Ref<HTMLImageElement>;
}

const resolveSrcString = (src: ImageProps["src"]): string | undefined =>
  typeof src === "string" ? src : undefined;

const Image = ({
  className,
  decoding,
  fallbackSrc,
  fetchPriority,
  loading,
  onError,
  onLoad,
  priority = false,
  ref,
  ...props
}: ImageProps) => {
  const initialSrc = resolveSrcString(props.src);
  // Server render and hydration start from what the server knows: nothing is
  // cached, converted or failed yet. The ref callback below then reports a
  // cached image as loaded right after the commit, as on a cold client render.
  const isHydrating = useIsHydrating();
  const [convertedSrc, setConvertedSrc] = useState(() =>
    isHydrating ? null : peekConvertedImageSrc(initialSrc)
  );
  const [isRecovering, setIsRecovering] = useState(
    () =>
      !isHydrating &&
      !peekConvertedImageSrc(initialSrc) &&
      shouldAttemptHeicConversion(initialSrc) &&
      isBrowserImageDecodeFailed(initialSrc)
  );
  const [imageLoadFailed, setImageLoadFailed] = useState(false);
  // Feed→detail remounts AvatarImage; skip opacity fade when bytes are warm.
  const [hasLoaded, setHasLoaded] = useState(
    () =>
      !isHydrating &&
      isBrowserImageCached(
        peekConvertedImageSrc(resolveSrcString(props.src)) ??
          resolveSrcString(props.src)
      )
  );
  // Known at mount: no lazy wait, no decode a frame later. The picture the
  // reader has just seen in the feed is there with the page it opens.
  const [isWarm] = useState(hasLoaded);
  const previousSrcRef = useRef(props.src);
  // Stay null until ref/onLoad notifies — pre-seeding the cached src skipped
  // parent onLoad (and natural-size measurement) on feed→detail remounts.
  const notifiedLoadSrcRef = useRef<string | null>(null);
  const recoverGenerationRef = useRef(0);
  // Only true while a convert promise is in flight — not the UI hide flag.
  const isRecoveringRef = useRef(false);

  const errorFallback = fallbackSrc ?? PLACEHOLDER_IMAGE;
  const displaySrc =
    convertedSrc ?? (imageLoadFailed ? errorFallback : props.src);
  const hideSrcSet = Boolean(convertedSrc || imageLoadFailed);

  const notifyLoaded = useCallback(
    (
      src: string | undefined,
      event?: SyntheticEvent<HTMLImageElement, Event>
    ) => {
      setHasLoaded(true);

      if (event) {
        rememberLoadedImage(src, event.currentTarget.currentSrc);
      }

      if (!src || notifiedLoadSrcRef.current === src) {
        return;
      }

      // Cache hits often skip the DOM `load` event; still notify parents so
      // LQIP / blur placeholders are cleared.
      notifiedLoadSrcRef.current = src;
      if (event) {
        onLoad?.(event);
      }
    },
    [onLoad]
  );

  const handleError = useCallback(
    (event?: SyntheticEvent<HTMLImageElement, Event>) => {
      if (isRecoveringRef.current) {
        return;
      }

      if (convertedSrc) {
        setHasLoaded(true);
        setIsRecovering(false);
        if (event) {
          onError?.(event);
        }
        return;
      }

      if (!imageLoadFailed && fallbackSrc && fallbackSrc !== props.src) {
        // Third-party thumbnail CDN fell back to the raw blob.
        reportThumbnailFallback(resolveSrcString(props.src));
        setImageLoadFailed(true);
        setHasLoaded(false);
        notifiedLoadSrcRef.current = null;
        return;
      }

      markBrowserImageDecodeFailed(resolveSrcString(props.src));
      markBrowserImageDecodeFailed(resolveSrcString(fallbackSrc));

      const recoverFrom = resolveSrcString(fallbackSrc ?? props.src);
      const cachedDisplayable = peekConvertedImageSrc(recoverFrom);

      if (cachedDisplayable) {
        setConvertedSrc(cachedDisplayable);
        setImageLoadFailed(false);
        setIsRecovering(false);
        setHasLoaded(false);
        notifiedLoadSrcRef.current = null;
        return;
      }

      if (!recoverFrom || !shouldAttemptHeicConversion(recoverFrom)) {
        setImageLoadFailed(true);
        setIsRecovering(false);
        setHasLoaded(true);
        if (event) {
          onError?.(event);
        }
        return;
      }

      const generation = recoverGenerationRef.current;
      isRecoveringRef.current = true;
      setIsRecovering(true);
      setHasLoaded(false);

      void resolveBrowserDisplayableImageSrc(recoverFrom).then(
        (displayable) => {
          if (generation !== recoverGenerationRef.current) {
            return;
          }

          isRecoveringRef.current = false;
          setIsRecovering(false);

          if (displayable) {
            setConvertedSrc(displayable);
            setImageLoadFailed(false);
            setHasLoaded(false);
            notifiedLoadSrcRef.current = null;
            return;
          }

          setImageLoadFailed(true);
          setHasLoaded(true);
          if (event) {
            onError?.(event);
          }
        }
      );
    },
    [convertedSrc, fallbackSrc, imageLoadFailed, onError, props.src]
  );

  const handleErrorRef = useRef(handleError);
  handleErrorRef.current = handleError;

  const handleLoad = useCallback(
    (event: SyntheticEvent<HTMLImageElement, Event>) => {
      notifyLoaded(resolveSrcString(displaySrc), event);
    },
    [displaySrc, notifyLoaded]
  );

  useLayoutEffect(() => {
    const src = resolveSrcString(props.src);
    const recovered = peekConvertedImageSrc(src);

    if (previousSrcRef.current !== props.src) {
      previousSrcRef.current = props.src;
      recoverGenerationRef.current += 1;
      isRecoveringRef.current = false;
      setConvertedSrc(recovered);
      setImageLoadFailed(false);
      const cached = isBrowserImageCached(recovered ?? src);
      setHasLoaded(cached);
      setIsRecovering(
        !recovered &&
          !cached &&
          shouldAttemptHeicConversion(src) &&
          isBrowserImageDecodeFailed(src)
      );
      notifiedLoadSrcRef.current = null;
    }

    if (isBrowserImageCached(recovered ?? src)) {
      notifyLoaded(recovered ?? src);
      return;
    }

    if (
      !recovered &&
      shouldAttemptHeicConversion(src) &&
      isBrowserImageDecodeFailed(src)
    ) {
      handleErrorRef.current();
    }
  }, [notifyLoaded, props.src]);

  const hideUntilLoaded = !hasLoaded && (!priority || isRecovering);

  return (
    <img
      {...props}
      alt={hasLoaded && !isRecovering ? props.alt || "" : ""}
      aria-hidden={
        props["aria-hidden"] ??
        (props.alt == null || props.alt === "" || !hasLoaded ? true : undefined)
      }
      className={cn(
        className,
        !priority &&
          !hasLoaded &&
          "transition-opacity duration-200 ease-standard",
        // Do not force opacity-100 over the tile's hide while HEIC recovers —
        // that painted the native broken image + "Gönderi eki" alt on detail.
        hideUntilLoaded ? "opacity-0" : hasLoaded ? "opacity-100" : undefined
      )}
      decoding={isWarm ? "sync" : (decoding ?? (priority ? "sync" : "async"))}
      fetchPriority={fetchPriority ?? (priority ? "high" : undefined)}
      loading={isWarm ? "eager" : (loading ?? (priority ? "eager" : "lazy"))}
      onError={handleError}
      onLoad={handleLoad}
      ref={(node) => {
        // Cached images can fire `load` before the listener attaches — still
        // notify with currentTarget so parents can read naturalWidth/Height.
        if (node?.complete && node.naturalWidth > 0) {
          notifyLoaded(resolveSrcString(displaySrc), {
            currentTarget: node
          } as SyntheticEvent<HTMLImageElement, Event>);
        } else if (
          node?.complete &&
          node.naturalWidth === 0 &&
          resolveSrcString(displaySrc)
        ) {
          handleErrorRef.current({
            currentTarget: node
          } as SyntheticEvent<HTMLImageElement, Event>);
        }

        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          (ref as { current: HTMLImageElement | null }).current = node;
        }
      }}
      sizes={hideSrcSet ? undefined : props.sizes}
      src={displaySrc}
      srcSet={hideSrcSet ? undefined : props.srcSet}
    />
  );
};

interface AvatarImageProps extends ImageProps {
  ref?: Ref<HTMLImageElement>;
}

export const AvatarImage = memo(
  ({
    fallbackSrc,
    height = 44,
    ref,
    width = 44,
    ...props
  }: AvatarImageProps) => (
    <Image
      fallbackSrc={fallbackSrc ?? DEFAULT_AVATAR}
      height={height}
      ref={ref}
      width={width}
      {...props}
    />
  )
);

export default memo(Image);
