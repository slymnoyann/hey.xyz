import { toast } from "sonner";
import generateUUID from "@/helpers//generateUUID";
import { convertHeicFileIfNeeded } from "@/helpers/convertHeicImage";
import { formatTranslation } from "@/i18n/formatTranslation";
import { getStoredTranslator } from "@/i18n/getStoredTranslator";
import type { NewAttachment } from "@/types/misc";
import compressImage from "./compressImage";

const BYTES_IN_MB = 1_000_000;
const MAX_UPLOAD_MB = 125;
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * BYTES_IN_MB;
const MAX_UPLOAD_LIMIT = MAX_UPLOAD_BYTES;

export const validateFileSize = (file: File): boolean => {
  const isImage = file.type.includes("image");
  const isVideo = file.type.includes("video");
  const isAudio = file.type.includes("audio");

  const t = getStoredTranslator();
  const maxMb = MAX_UPLOAD_LIMIT / BYTES_IN_MB;

  if (isImage && file.size > MAX_UPLOAD_LIMIT) {
    toast.error(formatTranslation(t("shared.post.imageSizeLimit"), { maxMb }));
    return false;
  }

  if (isVideo && file.size > MAX_UPLOAD_LIMIT) {
    toast.error(formatTranslation(t("shared.post.videoSizeLimit"), { maxMb }));
    return false;
  }

  if (isAudio && file.size > MAX_UPLOAD_LIMIT) {
    toast.error(formatTranslation(t("shared.post.audioSizeLimit"), { maxMb }));
    return false;
  }

  return true;
};

export const compressFiles = async (files: File[]): Promise<File[]> => {
  return Promise.all(
    files.map(async (file) => {
      const prepared = await convertHeicFileIfNeeded(file);

      if (prepared.type.includes("image") && !prepared.type.includes("gif")) {
        return await compressImage(prepared, {
          maxSizeMB: MAX_UPLOAD_MB,
          maxWidthOrHeight: 6000
        });
      }

      if (/^video\/(mp4|quicktime|x-m4v)$/.test(prepared.type)) {
        const { moveMp4IndexToFront } = await import("@/helpers/mp4FastStart");

        return await moveMp4IndexToFront(prepared);
      }

      return prepared;
    })
  );
};

const inferAttachmentType = (file: File): NewAttachment["type"] => {
  if (file.type.includes("image")) {
    return "Image";
  }
  if (file.type.includes("video")) {
    return "Video";
  }
  if (file.type.includes("audio")) {
    return "Audio";
  }
  const name = file.name.toLowerCase();
  if (/\.(jpe?g|png|gif|webp|svg|heic|heif|bmp)$/i.test(name)) {
    return "Image";
  }
  if (/\.(mp4|mpeg|ogg|webm|mov|m4v|qt)$/i.test(name)) {
    return "Video";
  }
  return "Audio";
};

export const createPreviewAttachments = (files: File[]): NewAttachment[] => {
  return files.map((file) => ({
    file,
    id: generateUUID(),
    mimeType: file.type,
    previewUri: URL.createObjectURL(file),
    type: inferAttachmentType(file)
  }));
};

export const applyCompressedFilesToPreviews = (
  previews: NewAttachment[],
  compressedFiles: File[]
): NewAttachment[] =>
  previews.map((preview, index) => {
    const compressed = compressedFiles[index];
    if (!compressed || preview.file === compressed) {
      return preview;
    }
    if (preview.previewUri.startsWith("blob:")) {
      URL.revokeObjectURL(preview.previewUri);
    }
    return {
      ...preview,
      file: compressed,
      mimeType: compressed.type || preview.mimeType,
      previewUri: URL.createObjectURL(compressed),
      type: inferAttachmentType(compressed)
    };
  });

const composerMimeType = (type: NewAttachment["type"]): string => {
  if (type === "Image") {
    return "image/jpeg";
  }

  if (type === "Video") {
    return "video/mp4";
  }

  return "audio/mpeg";
};

export const toComposerAttachment = (media: {
  height?: number;
  type: NewAttachment["type"];
  uri: string;
  width?: number;
}): NewAttachment => ({
  id: generateUUID(),
  mimeType: composerMimeType(media.type),
  previewUri: media.uri,
  type: media.type,
  uri: media.uri,
  ...(media.height ? { height: media.height } : {}),
  ...(media.width ? { width: media.width } : {})
});
