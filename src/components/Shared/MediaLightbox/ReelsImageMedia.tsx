import { MagnifyingGlassMinusIcon } from "@heroicons/react/24/outline";
import {
  memo,
  type SyntheticEvent,
  useCallback,
  useEffect,
  useRef
} from "react";
import {
  REELS_CHROME_TOP_INSET_CLASS,
  REELS_PILL_BADGE_CLASS
} from "@/components/Shared/MediaLightbox/reelsChromeControls";
import Image from "@/components/Shared/UI/Image";
import { TRANSFORMS } from "@/data/constants";
import cn from "@/helpers/cn";
import { getFeedAttachmentImageSrc } from "@/helpers/feedMediaUrl";
import type { PostLightboxMediaItem } from "@/helpers/mediaLightbox/getPostLightboxMediaItems";
import { getReelsImageHandoff } from "@/helpers/mediaLightbox/reelsImageHandoff";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import useLightboxGestures from "@/hooks/useLightboxGestures";
import { useLocale } from "@/hooks/useLocale";

const SINGLE_TAP_DELAY_MS = 220;

interface ReelsImageMediaProps {
  item: PostLightboxMediaItem;
  isActive: boolean;
  onAspectRatioChange?: (ratio: number) => void;
  onMediaSettled?: () => void;
  onToggleChrome: () => void;
  onZoomChange?: (isZoomed: boolean) => void;
  toggleChromeLabel: string;
}

const noop = () => undefined;

const ReelsImageMedia = ({
  item,
  isActive,
  onAspectRatioChange,
  onMediaSettled,
  onToggleChrome,
  onZoomChange,
  toggleChromeLabel
}: ReelsImageMediaProps) => {
  const { t } = useLocale();
  const clickTimeoutRef = useRef<number | null>(null);
  const {
    handleImageDoubleClick,
    handleSurfacePointerCancel,
    handleSurfacePointerDown,
    handleSurfacePointerMove,
    handleSurfacePointerUp,
    imageStyle,
    resetGestures,
    scale
  } = useLightboxGestures({
    enabled: isActive,
    enableSwipeNavigation: false,
    imageCount: 1,
    onNext: noop,
    onPrevious: noop
  });

  const isZoomed = scale > 1;

  const clearClickTimeout = useCallback(() => {
    if (clickTimeoutRef.current == null) {
      return;
    }

    window.clearTimeout(clickTimeoutRef.current);
    clickTimeoutRef.current = null;
  }, []);

  useEffect(() => clearClickTimeout, [clearClickTimeout]);

  useEffect(() => {
    if (!isActive) {
      return;
    }

    onZoomChange?.(isZoomed);
  }, [isActive, isZoomed, onZoomChange]);

  const handleClick = useCallback(() => {
    if (isZoomed) {
      return;
    }

    if (clickTimeoutRef.current != null) {
      clearClickTimeout();
      return;
    }

    clickTimeoutRef.current = window.setTimeout(() => {
      clickTimeoutRef.current = null;
      onToggleChrome();
    }, SINGLE_TAP_DELAY_MS);
  }, [clearClickTimeout, isZoomed, onToggleChrome]);

  const handleDoubleClick = useCallback(() => {
    clearClickTimeout();
    handleImageDoubleClick();
  }, [clearClickTimeout, handleImageDoubleClick]);

  const handleImageLoad = useCallback(
    (event: SyntheticEvent<HTMLImageElement>) => {
      const img = event.currentTarget;

      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        onAspectRatioChange?.(img.naturalWidth / img.naturalHeight);
      }

      onMediaSettled?.();
    },
    [onAspectRatioChange, onMediaSettled]
  );

  const imageSrc =
    getReelsImageHandoff(item.uri) ??
    getFeedAttachmentImageSrc(item.uri, TRANSFORMS.ATTACHMENT);

  return (
    <div className="relative flex size-full min-h-0 items-center justify-center overflow-hidden bg-black">
      {imageSrc ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <img
            alt=""
            className="size-full scale-110 object-cover opacity-25 blur-3xl saturate-125"
            decoding="async"
            src={imageSrc}
          />
          <div className="absolute inset-0 bg-black/50" />
        </div>
      ) : null}

      <button
        aria-label={toggleChromeLabel}
        className={cn(
          "relative z-local flex size-full min-h-0 items-center justify-center overflow-hidden border-0 bg-transparent p-0",
          isZoomed ? "cursor-grab active:cursor-grabbing" : "cursor-default"
        )}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        onPointerCancel={handleSurfacePointerCancel}
        onPointerDown={handleSurfacePointerDown}
        onPointerMove={handleSurfacePointerMove}
        onPointerUp={handleSurfacePointerUp}
        type="button"
      >
        <Image
          alt={item.alt || ""}
          className="size-full touch-manipulation select-none object-contain transition-transform duration-75"
          decoding={isActive ? "sync" : "async"}
          draggable={false}
          fallbackSrc={item.uri !== imageSrc ? item.uri : undefined}
          fetchPriority={isActive ? "high" : undefined}
          onLoad={handleImageLoad}
          priority={isActive}
          src={imageSrc}
          style={imageStyle}
        />
      </button>

      {isZoomed ? (
        <button
          aria-label={t("common.reels.resetZoom")}
          className={cn(
            REELS_PILL_BADGE_CLASS,
            "pointer-events-auto absolute left-1/2 z-sticky -translate-x-1/2 cursor-pointer hover:bg-black/70",
            REELS_CHROME_TOP_INSET_CLASS
          )}
          onClick={(event) => {
            stopEventPropagation(event);
            resetGestures();
          }}
          type="button"
        >
          <MagnifyingGlassMinusIcon aria-hidden className="size-icon-sm" />
          <span className="tabular-nums">{scale.toFixed(1)}×</span>
          <span aria-hidden className="text-white/40">
            ·
          </span>
          <span>{t("common.reels.resetZoom")}</span>
        </button>
      ) : null}
    </div>
  );
};

export default memo(ReelsImageMedia);
