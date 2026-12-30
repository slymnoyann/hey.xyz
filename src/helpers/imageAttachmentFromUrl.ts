import generateUUID from "@/helpers/generateUUID";
import type { NewAttachment } from "@/types/misc";

const IMAGE_MIME_BY_EXTENSION: Record<string, string> = {
  avif: "image/avif",
  bmp: "image/bmp",
  gif: "image/gif",
  heic: "image/heic",
  heif: "image/heif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
  svg: "image/svg+xml",
  webp: "image/webp"
};

const mimeTypeForImageUrl = (url: string): string => {
  try {
    const extension = new URL(url).pathname.split(".").pop()?.toLowerCase();

    if (extension && IMAGE_MIME_BY_EXTENSION[extension]) {
      return IMAGE_MIME_BY_EXTENSION[extension];
    }
  } catch {
    // Fall through to jpeg.
  }

  return "image/jpeg";
};

/** A remote image address the composer can show without uploading a file. */
export const imageAttachmentFromUrl = (url: string): NewAttachment => ({
  id: generateUUID(),
  mimeType: mimeTypeForImageUrl(url),
  previewUri: url,
  type: "Image",
  uri: url
});
