import { MediaAudioMimeType } from "@lens-protocol/metadata";
import { MAX_IMAGE_UPLOAD } from "@/data/constants";
import type { NewAttachment } from "@/types/misc";

const AudioMimeType = Object.values(MediaAudioMimeType);

export const VideoMimeType = [
  "video/mp4",
  "video/mpeg",
  "video/ogg",
  "video/webm",
  "video/quicktime"
];

const IMAGE_EXTENSION = /\.(jpe?g|png|gif|webp|svg|heic|heif|bmp)$/i;
const VIDEO_EXTENSION = /\.(mp4|mpeg|ogg|webm|mov|m4v|qt)$/i;
const AUDIO_EXTENSION = /\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i;

const isImageFile = (file: File): boolean =>
  file.type.startsWith("image") || IMAGE_EXTENSION.test(file.name);

const isVideoFile = (file: File): boolean =>
  file.type.startsWith("video") ||
  VideoMimeType.includes(file.type) ||
  VIDEO_EXTENSION.test(file.name);

const isAudioFile = (file: File): boolean =>
  file.type.startsWith("audio") ||
  (AudioMimeType as readonly string[]).includes(file.type) ||
  AUDIO_EXTENSION.test(file.name);

const isFileTypeAllowed = (file: File): boolean =>
  isImageFile(file) || isVideoFile(file) || isAudioFile(file);

/** What stops these files from joining the current attachments, if anything. */
export const validateAttachmentFiles = (
  files: ArrayLike<File>,
  attachments: Pick<NewAttachment, "type">[]
): "count" | "type" | null => {
  const fileList = Array.from(files);

  if (!fileList.every(isFileTypeAllowed)) {
    return "type";
  }

  const allImages = fileList.every(isImageFile);
  const hasNonImage = attachments.some(({ type }) => type !== "Image");
  const fits = allImages
    ? !hasNonImage && attachments.length + fileList.length <= MAX_IMAGE_UPLOAD
    : attachments.length === 0 && fileList.length === 1;

  return fits ? null : "count";
};
