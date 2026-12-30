import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import {
  MusicalNoteIcon,
  PhotoIcon,
  VideoCameraIcon
} from "@heroicons/react/24/outline";
import {
  MediaAudioMimeType,
  MediaImageMimeType
} from "@lens-protocol/metadata";
import type { ChangeEvent, JSX, PointerEvent, RefObject } from "react";
import { memo, useEffect, useId, useRef } from "react";
import { toast } from "sonner";
import {
  composerToolbarActionActiveClassName,
  composerToolbarActionClassName,
  composerToolbarBadgeClassName
} from "@/components/Composer/composerToolbarStyles";
import Spinner from "@/components/Shared/UI/Spinner";
import Tooltip from "@/components/Shared/UI/Tooltip";
import { MAX_IMAGE_UPLOAD } from "@/data/constants";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { SURFACE_FLOAT_DROPDOWN_CLASS } from "@/helpers/surfaceLayers";
import {
  VideoMimeType,
  validateAttachmentFiles
} from "@/helpers/validateAttachmentFiles";
import { useLocale } from "@/hooks/useLocale";
import useUploadAttachments from "@/hooks/useUploadAttachments";
import { formatTranslation } from "@/i18n/formatTranslation";
import { usePostAttachmentStore } from "@/store/non-persisted/post/usePostAttachmentStore";

const ImageMimeType = Object.values(MediaImageMimeType);
const AudioMimeType = Object.values(MediaAudioMimeType);

interface AttachmentProps {
  autoOpen?: boolean;
  onAutoOpenHandled?: () => void;
}

const Attachment = ({
  autoOpen = false,
  onAutoOpenHandled
}: AttachmentProps) => {
  const { t } = useLocale();
  const { attachments, isUploading, setMediaError } = usePostAttachmentStore();
  const { handleUploadAttachments } = useUploadAttachments();
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!autoOpen) {
      return;
    }

    onAutoOpenHandled?.();
    window.requestAnimationFrame(() => {
      triggerRef.current?.click();
    });
  }, [autoOpen, onAutoOpenHandled]);

  const handleAttachment = async (evt: ChangeEvent<HTMLInputElement>) => {
    const { files } = evt.target;
    if (!files?.length) {
      return;
    }

    const error = validateAttachmentFiles(files, attachments);

    if (error === "count") {
      setMediaError(
        formatTranslation(t("home.composer.validation.attachmentCountLimit"), {
          maxImages: MAX_IMAGE_UPLOAD
        })
      );
      evt.target.value = "";
      return;
    }
    if (error === "type") {
      toast.error(t("shared.post.fileFormatNotAllowed"));
      evt.target.value = "";
      return;
    }
    try {
      umami.track("upload_attachment");
      await handleUploadAttachments(files);
    } catch {
      toast.error(t("shared.post.uploadFailed"));
    } finally {
      evt.target.value = "";
    }
  };

  const hasAttachments = attachments.length > 0;
  const hasNonImage = attachments.some(
    (attachment) => attachment.type !== "Image"
  );
  const disableImageUpload =
    hasNonImage || attachments.length >= MAX_IMAGE_UPLOAD;
  const disableOtherUpload = hasAttachments;
  const isAtCapacity = disableImageUpload && disableOtherUpload;

  const handleOpenFilePicker = (
    inputRef: RefObject<HTMLInputElement | null>,
    disabled: boolean
  ) => {
    if (disabled) {
      return;
    }
    hapticSelection();
    inputRef.current?.click();
  };

  const renderUploadOption = (
    label: string,
    icon: JSX.Element,
    disabled: boolean,
    inputRef: RefObject<HTMLInputElement | null>
  ) => (
    <MenuItem
      as="button"
      className={({ focus }) =>
        cn(
          "menu-item !m-0 flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-control px-2.5 text-left",
          { "dropdown-active": focus, "opacity-50": disabled }
        )
      }
      disabled={disabled}
      onClick={() => handleOpenFilePicker(inputRef, disabled)}
      type="button"
    >
      <span className="flex size-4 shrink-0 items-center justify-center">
        {icon}
      </span>
      <span className="min-w-0 flex-1 text-sm">{label}</span>
    </MenuItem>
  );

  const imageAccept = [...ImageMimeType, "image/*"].join(",");
  const videoAccept = [...VideoMimeType, "video/*"].join(",");
  const audioAccept = [...AudioMimeType, "audio/*"].join(",");

  const handleMenuPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.stopPropagation();
  };

  const imageLabel =
    hasAttachments && !hasNonImage
      ? `${t("home.composer.uploadImages")} (${attachments.length}/${MAX_IMAGE_UPLOAD})`
      : t("home.composer.uploadImages");

  return (
    <Menu
      as="div"
      className="relative inline-flex items-center"
      onClick={(event) => event.stopPropagation()}
      onPointerDown={handleMenuPointerDown}
    >
      {({ open }) => (
        <>
          <input
            accept={imageAccept}
            aria-hidden
            className="sr-only"
            disabled={disableImageUpload}
            id={`${id}_image`}
            multiple
            onChange={handleAttachment}
            ref={imageInputRef}
            tabIndex={-1}
            type="file"
          />
          <input
            accept={videoAccept}
            aria-hidden
            className="sr-only"
            disabled={disableOtherUpload}
            id={`${id}_video`}
            onChange={handleAttachment}
            ref={videoInputRef}
            tabIndex={-1}
            type="file"
          />
          <input
            accept={audioAccept}
            aria-hidden
            className="sr-only"
            disabled={disableOtherUpload}
            id={`${id}_audio`}
            onChange={handleAttachment}
            ref={audioInputRef}
            tabIndex={-1}
            type="file"
          />
          <Tooltip
            content={t("home.composer.attachMedia")}
            placement="top"
            withDelay
          >
            <MenuButton
              aria-busy={isUploading}
              aria-label={t("home.composer.attachMedia")}
              className={cn(
                composerToolbarActionClassName,
                (hasAttachments || open) &&
                  composerToolbarActionActiveClassName,
                isAtCapacity && "opacity-50"
              )}
              disabled={isUploading || isAtCapacity}
              onClick={(event) => event.stopPropagation()}
              onPointerDown={(event) => event.stopPropagation()}
              ref={triggerRef}
            >
              {isUploading ? (
                <Spinner size="sm" />
              ) : (
                <PhotoIcon className="size-icon-lg" />
              )}
              {hasAttachments && !isUploading ? (
                <span aria-hidden className={composerToolbarBadgeClassName}>
                  {attachments.length}
                </span>
              ) : null}
            </MenuButton>
          </Tooltip>
          <MenuItems
            anchor="bottom start"
            className={cn(
              "z-menu mt-1 w-48 min-w-48 overflow-hidden p-1 focus:outline-hidden data-closed:scale-100 data-open:scale-100",
              SURFACE_FLOAT_DROPDOWN_CLASS
            )}
            transition
          >
            {renderUploadOption(
              imageLabel,
              <PhotoIcon className="size-icon-sm" />,
              disableImageUpload,
              imageInputRef
            )}
            {renderUploadOption(
              t("home.composer.uploadVideo"),
              <VideoCameraIcon className="size-icon-sm" />,
              disableOtherUpload,
              videoInputRef
            )}
            {renderUploadOption(
              t("home.composer.uploadAudio"),
              <MusicalNoteIcon className="size-icon-sm" />,
              disableOtherUpload,
              audioInputRef
            )}
          </MenuItems>
        </>
      )}
    </Menu>
  );
};

export default memo(Attachment);
