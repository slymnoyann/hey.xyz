import { Dialog, DialogPanel } from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { ArrowLeftIcon, ArrowRightIcon } from "@heroicons/react/24/solid";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import Spinner from "@/components/Shared/UI/Spinner";
import cn from "@/helpers/cn";
import {
  peekConvertedImageSrc,
  resolveBrowserDisplayableImageSrc
} from "@/helpers/convertHeicImage";
import { FOCUS_RING_ON_MEDIA_CLASS } from "@/helpers/interactionStyles";
import useCloseOnRouteChange from "@/hooks/useCloseOnRouteChange";
import { useHotkeys } from "@/hooks/useHotkeys";
import useLightboxGestures from "@/hooks/useLightboxGestures";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

interface LightBoxProps {
  show: boolean;
  onClose: () => void;
  images: string[];
  initialIndex?: number;
}

const lightboxControlButtonClassName = FOCUS_RING_ON_MEDIA_CLASS;

const lightboxCloseButtonClassName =
  "flex size-11 shrink-0 items-center justify-center rounded-full bg-black/70 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)] backdrop-blur-md transition-[background-color,transform] duration-150 ease-standard before:absolute before:-inset-1 before:content-[''] hover:bg-black/85 active:scale-95 motion-reduce:active:scale-100 md:size-10";

const lightboxCloseIconClassName = "size-icon-lg";

const lightboxNavButtonClassName =
  "flex size-11 shrink-0 items-center justify-center rounded-full bg-black/70 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)] backdrop-blur-md transition-[background-color,transform] duration-150 ease-standard before:absolute before:-inset-1 before:content-[''] hover:bg-black/85 active:scale-95 motion-reduce:active:scale-100 md:size-10";

const lightboxNavIconClassName = "size-icon-lg";

const LightBox = ({
  show,
  onClose,
  images,
  initialIndex = 0
}: LightBoxProps) => {
  const { t } = useLocale();
  useCloseOnRouteChange(show, onClose);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isLoading, setIsLoading] = useState(true);

  const currentImage = useMemo(
    () => images[currentIndex],
    [currentIndex, images]
  );
  const [displayImage, setDisplayImage] = useState(
    () => peekConvertedImageSrc(currentImage) ?? currentImage
  );

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => {
      const next = Math.min(prev + 1, images.length - 1);
      if (next !== prev) {
        setIsLoading(true);
      }
      return next;
    });
  }, [images.length]);

  const handlePrevious = useCallback(() => {
    setCurrentIndex((prev) => {
      const prevIndex = Math.max(prev - 1, 0);
      if (prevIndex !== prev) {
        setIsLoading(true);
      }
      return prevIndex;
    });
  }, []);

  const {
    handleImageDoubleClick,
    handleSurfacePointerCancel,
    handleSurfacePointerDown,
    handleSurfacePointerMove,
    handleSurfacePointerUp,
    imageStyle,
    resetGestures
  } = useLightboxGestures({
    enabled: show,
    imageCount: images.length,
    onNext: handleNext,
    onPrevious: handlePrevious
  });

  useEffect(() => {
    if (show) {
      setCurrentIndex(initialIndex);
      setIsLoading(true);
      resetGestures();
    }
  }, [initialIndex, resetGestures, show]);

  useEffect(() => {
    resetGestures();
  }, [currentIndex, resetGestures]);

  useEffect(() => {
    setDisplayImage(peekConvertedImageSrc(currentImage) ?? currentImage);
  }, [currentImage]);

  const handleImageError = useCallback(() => {
    void resolveBrowserDisplayableImageSrc(currentImage).then((displayable) => {
      if (displayable) {
        setDisplayImage(displayable);
        return;
      }

      setIsLoading(false);
    });
  }, [currentImage]);

  useHotkeys("escape", onClose, { enabled: show });
  useHotkeys("arrowright", handleNext, { enabled: show });
  useHotkeys("arrowleft", handlePrevious, { enabled: show });

  return (
    <Dialog
      className="relative z-modal overscroll-contain"
      onClose={onClose}
      open={show}
    >
      <div
        aria-hidden="true"
        className="motion-fade-in fixed inset-0 bg-black/70 backdrop-blur-sm dark:bg-black/85"
      />
      <div className="fixed inset-0 flex items-center justify-center p-4 sm:p-6">
        <DialogPanel className="motion-overlay relative flex max-w-full items-center justify-center">
          <button
            aria-label={t("common.accessibility.close")}
            className={cn(
              lightboxCloseButtonClassName,
              lightboxControlButtonClassName,
              "fixed top-[max(0.75rem,env(safe-area-inset-top,0px))] right-[max(0.75rem,env(safe-area-inset-right,0px))] z-local"
            )}
            onClick={onClose}
            type="button"
          >
            <XMarkIcon aria-hidden className={lightboxCloseIconClassName} />
          </button>
          {images.length > 1 ? (
            <>
              <button
                aria-label={t("common.accessibility.previousImage")}
                className={cn(
                  lightboxNavButtonClassName,
                  lightboxControlButtonClassName,
                  "fixed top-1/2 left-[max(0.75rem,env(safe-area-inset-left,0px))] z-local -translate-y-1/2",
                  { "cursor-not-allowed opacity-50": currentIndex === 0 }
                )}
                disabled={currentIndex === 0}
                onClick={handlePrevious}
                type="button"
              >
                <ArrowLeftIcon
                  aria-hidden
                  className={lightboxNavIconClassName}
                />
              </button>
              <button
                aria-label={t("common.accessibility.nextImage")}
                className={cn(
                  lightboxNavButtonClassName,
                  lightboxControlButtonClassName,
                  "fixed top-1/2 right-[max(0.75rem,env(safe-area-inset-right,0px))] z-local -translate-y-1/2",
                  {
                    "cursor-not-allowed opacity-50":
                      currentIndex === images.length - 1
                  }
                )}
                disabled={currentIndex === images.length - 1}
                onClick={handleNext}
                type="button"
              >
                <ArrowRightIcon
                  aria-hidden
                  className={lightboxNavIconClassName}
                />
              </button>
            </>
          ) : null}
          <div
            className="relative flex items-center justify-center"
            onPointerCancel={handleSurfacePointerCancel}
            onPointerDown={handleSurfacePointerDown}
            onPointerMove={handleSurfacePointerMove}
            onPointerUp={handleSurfacePointerUp}
          >
            {isLoading ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <Spinner className="text-white" size="md" />
              </div>
            ) : null}
            <img
              alt={formatTranslation(t("common.accessibility.imagePosition"), {
                current: currentIndex + 1,
                total: images.length
              })}
              className="h-auto max-h-[clamp(16rem,75dvh,32rem)] w-auto max-w-[clamp(16rem,90vw,48rem)] cursor-zoom-in touch-manipulation select-none object-contain transition-transform duration-75"
              draggable={false}
              height={768}
              loading="lazy"
              onDoubleClick={handleImageDoubleClick}
              onError={handleImageError}
              onLoad={() => setIsLoading(false)}
              src={displayImage}
              style={imageStyle}
              width={1024}
            />
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
};

export default memo(LightBox);
