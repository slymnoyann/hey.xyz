import { XMarkIcon } from "@heroicons/react/24/outline";
import {
  lazy,
  memo,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import ChooseThumbnail from "@/components/Composer/ChooseThumbnail";
import AttachmentImageTile from "@/components/Shared/Post/AttachmentImageTile";
import GifBadge from "@/components/Shared/Post/GifBadge";
import {
  COMPOSER_PREVIEW_INSET_CLASS,
  MAX_IMAGE_UPLOAD
} from "@/data/constants";
import {
  ATTACHMENT_MEDIA_SHELL_CLASS,
  ATTACHMENT_MOSAIC_CELL_RADIUS_CLASS,
  ATTACHMENT_MOSAIC_GAP_CLASS,
  getAttachmentCellClass,
  getAttachmentGridClass
} from "@/helpers/attachmentGridLayout";
import cn from "@/helpers/cn";
import { isGifAttachment } from "@/helpers/feedMediaUrl";
import { hapticSelection } from "@/helpers/haptics";
import {
  MOBILE_MAX_WIDTH_QUERY,
  resolveFeedViewportTier,
  TABLET_MAX_WIDTH_QUERY
} from "@/helpers/mobileFeedPerformance";
import {
  getFeedMediaFrameStyle,
  resolveFeedMediaFrame
} from "@/helpers/resolveFeedMediaFrame";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import { usePostAttachmentStore } from "@/store/non-persisted/post/usePostAttachmentStore";
import {
  DEFAULT_VIDEO_THUMBNAIL,
  usePostVideoStore
} from "@/store/non-persisted/post/usePostVideoStore";
import type { NewAttachment } from "@/types/misc";

const Audio = lazy(() => import("@/components/Shared/Audio"));

const COMPOSER_ATTACHMENTS_OUTER_CLASS = cn(
  "mt-3 w-full min-w-0 max-w-full overflow-visible",
  COMPOSER_PREVIEW_INSET_CLASS
);

const resolveSyncFeedViewportTier = () => {
  if (typeof window === "undefined") {
    return resolveFeedViewportTier({ isMobile: false, isTablet: false });
  }

  return resolveFeedViewportTier({
    isMobile: window.matchMedia(MOBILE_MAX_WIDTH_QUERY).matches,
    isTablet: window.matchMedia(TABLET_MAX_WIDTH_QUERY).matches
  });
};

interface NewAttachmentsProps {
  attachments: NewAttachment[];
  hideDelete?: boolean;
}

const NewAttachments = ({
  attachments = [],
  hideDelete = false
}: NewAttachmentsProps) => {
  const { t } = useLocale();
  const { removeAttachments } = usePostAttachmentStore();
  const { setVideoDurationInSeconds, setVideoThumbnail } = usePostVideoStore();
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaFrameTier = resolveSyncFeedViewportTier();
  const [measuredPrimarySize, setMeasuredPrimarySize] = useState<{
    height: number;
    width: number;
  } | null>(null);
  const [measuredVideoSize, setMeasuredVideoSize] = useState<{
    height: number;
    width: number;
  } | null>(null);

  const slicedAttachments = useMemo(() => {
    if (
      attachments.some(
        (attachment) =>
          attachment.type === "Video" || attachment.type === "Audio"
      )
    ) {
      return attachments.slice(0, 1);
    }

    return attachments.slice(0, MAX_IMAGE_UPLOAD);
  }, [attachments]);

  const attachmentsLength = slicedAttachments.length;
  const isImagesOnlyGrid =
    attachmentsLength > 0 &&
    slicedAttachments.every((attachment) => attachment.type === "Image");
  const isSingleImage = isImagesOnlyGrid && attachmentsLength === 1;
  const primaryImage = isImagesOnlyGrid ? slicedAttachments[0] : undefined;
  const videoAttachment = slicedAttachments.find(
    (attachment) => attachment.type === "Video"
  );

  useEffect(() => {
    setMeasuredPrimarySize(null);
  }, [primaryImage?.id, primaryImage?.previewUri]);

  useEffect(() => {
    setMeasuredVideoSize(null);
  }, [videoAttachment?.id, videoAttachment?.previewUri]);

  const imageFrame = useMemo(() => {
    if (!isImagesOnlyGrid || !primaryImage) {
      return null;
    }

    return resolveFeedMediaFrame({
      height: measuredPrimarySize?.height ?? primaryImage.height ?? undefined,
      imageCount: attachmentsLength,
      isFeedSingleImage: isSingleImage,
      mediaType: "image",
      tier: mediaFrameTier,
      width: measuredPrimarySize?.width ?? primaryImage.width ?? undefined
    });
  }, [
    attachmentsLength,
    isImagesOnlyGrid,
    isSingleImage,
    measuredPrimarySize,
    mediaFrameTier,
    primaryImage
  ]);

  const videoFrame = useMemo(() => {
    if (!videoAttachment) {
      return null;
    }

    return resolveFeedMediaFrame({
      height: measuredVideoSize?.height ?? videoAttachment.height ?? undefined,
      mediaType: "video",
      tier: mediaFrameTier,
      width: measuredVideoSize?.width ?? videoAttachment.width ?? undefined
    });
  }, [measuredVideoSize, mediaFrameTier, videoAttachment]);

  const handlePrimaryNaturalSize = useCallback(
    (size: { height: number; width: number }) => {
      if (!isSingleImage) {
        return;
      }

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
    },
    [isSingleImage]
  );

  const handleVideoLoadedData = useCallback(() => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    if (video.duration && video.duration !== Number.POSITIVE_INFINITY) {
      setVideoDurationInSeconds(String(Math.round(video.duration)));
    }

    if (video.videoWidth > 0 && video.videoHeight > 0) {
      setMeasuredVideoSize({
        height: video.videoHeight,
        width: video.videoWidth
      });
    }
  }, [setVideoDurationInSeconds]);

  useEffect(() => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    video.addEventListener("loadeddata", handleVideoLoadedData);

    if (video.readyState >= 1) {
      handleVideoLoadedData();
    }

    return () => {
      video.removeEventListener("loadeddata", handleVideoLoadedData);
    };
  }, [handleVideoLoadedData, videoAttachment?.previewUri]);

  const handleRemoveAttachment = (attachment: NewAttachment) => {
    if (!attachment.id) {
      return;
    }

    hapticSelection();

    if (attachment.type === "Video") {
      setVideoDurationInSeconds("");
      setVideoThumbnail(DEFAULT_VIDEO_THUMBNAIL);
    }

    removeAttachments([attachment.id]);
  };

  const removeButton = (attachment: NewAttachment) =>
    hideDelete ? null : (
      <button
        aria-label={t("home.composer.removeAttachmentAria")}
        className="absolute top-0.5 right-0.5 z-sticky flex size-11 items-center justify-center"
        onClick={(event) => {
          stopEventPropagation(event);
          handleRemoveAttachment(attachment);
        }}
        type="button"
      >
        <span className="flex size-7 items-center justify-center rounded-full bg-black/70 text-white shadow-card ring-1 ring-white/25 backdrop-blur-sm">
          <XMarkIcon aria-hidden className="size-icon-sm stroke-[2.25]" />
        </span>
      </button>
    );

  if (attachmentsLength === 0) {
    return null;
  }

  if (isImagesOnlyGrid && imageFrame) {
    return (
      <div className={COMPOSER_ATTACHMENTS_OUTER_CLASS}>
        <div
          className={ATTACHMENT_MEDIA_SHELL_CLASS}
          style={getFeedMediaFrameStyle(imageFrame, mediaFrameTier)}
        >
          <div
            className={cn(
              "grid h-full min-h-0 w-full",
              ATTACHMENT_MOSAIC_GAP_CLASS,
              getAttachmentGridClass(attachmentsLength)
            )}
          >
            {slicedAttachments.map((attachment, index) => {
              const isGif = isGifAttachment(attachment);

              return (
                <div
                  className={cn(
                    "relative h-full min-h-0 min-w-0 overflow-hidden bg-transparent",
                    attachmentsLength > 1 &&
                      ATTACHMENT_MOSAIC_CELL_RADIUS_CLASS,
                    getAttachmentCellClass(attachmentsLength, index)
                  )}
                  key={attachment.id}
                  onClick={stopEventPropagation}
                >
                  <AttachmentImageTile
                    alt={
                      isGif
                        ? `${t("common.attachmentAlt")}. ${t("home.composer.gif")}`
                        : t("common.attachmentAlt")
                    }
                    aspectHeight={imageFrame.aspectHeight}
                    aspectWidth={imageFrame.aspectWidth}
                    height={attachment.height}
                    layoutReserveAspect={isSingleImage}
                    loading="eager"
                    objectFit={isSingleImage ? "contain" : "cover"}
                    onError={({ currentTarget }) => {
                      if (
                        attachment.uri &&
                        currentTarget.src !== attachment.uri
                      ) {
                        currentTarget.src = attachment.uri;
                        return;
                      }

                      currentTarget.src = attachment.previewUri;
                    }}
                    onNaturalSize={
                      index === 0 && isSingleImage
                        ? handlePrimaryNaturalSize
                        : undefined
                    }
                    showBlurBackdrop={false}
                    src={
                      isGif
                        ? (attachment.uri ?? attachment.previewUri)
                        : attachment.previewUri
                    }
                    width={attachment.width}
                  />
                  {isGif ? <GifBadge label={t("home.composer.gif")} /> : null}
                  {removeButton(attachment)}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (videoAttachment && videoFrame) {
    return (
      <div className={COMPOSER_ATTACHMENTS_OUTER_CLASS}>
        <div
          className={cn(ATTACHMENT_MEDIA_SHELL_CLASS, "relative")}
          onClick={stopEventPropagation}
          style={getFeedMediaFrameStyle(videoFrame, mediaFrameTier)}
        >
          <video
            className="h-full w-full object-cover"
            controls
            controlsList="nodownload noplaybackrate"
            disablePictureInPicture
            disableRemotePlayback
            ref={videoRef}
            src={videoAttachment.previewUri}
          />
          {removeButton(videoAttachment)}
        </div>
        <div className="mt-2">
          <ChooseThumbnail />
        </div>
      </div>
    );
  }

  return (
    <div className={COMPOSER_ATTACHMENTS_OUTER_CLASS}>
      <div className="grid w-full min-w-0 max-w-full gap-2">
        {slicedAttachments.map((attachment) => {
          if (attachment.type === "Audio") {
            return (
              <div
                className="relative w-full overflow-hidden"
                key={attachment.id}
                onClick={stopEventPropagation}
              >
                <Suspense fallback={null}>
                  <Audio isNew poster="" src={attachment.previewUri} />
                </Suspense>
                {removeButton(attachment)}
              </div>
            );
          }

          return null;
        })}
      </div>
    </div>
  );
};

export default memo(NewAttachments);
