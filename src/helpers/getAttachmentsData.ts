import { sanitizeMediaDimension } from "@/helpers/sanitizeMediaDimension";
import type { AnyMediaFragment, Maybe } from "@/indexer/generated";
import type { AttachmentData } from "@/types/misc";
import sanitizeDStorageUrl from "./sanitizeDStorageUrl";

const readOptionalMediaDimensions = (media: {
  height?: number | null;
  width?: number | null;
}): { height?: number; width?: number } => ({
  height: sanitizeMediaDimension(media.height),
  width: sanitizeMediaDimension(media.width)
});

const getAttachmentsData = (
  attachments?: Maybe<AnyMediaFragment[]>
): AttachmentData[] => {
  if (!attachments) {
    return [];
  }

  return attachments.map((attachment) => {
    switch (attachment.__typename) {
      case "MediaImage": {
        const altTag =
          "altTag" in attachment && typeof attachment.altTag === "string"
            ? attachment.altTag.trim()
            : "";

        return {
          ...readOptionalMediaDimensions(
            attachment as { height?: number | null; width?: number | null }
          ),
          ...(altTag ? { alt: altTag } : {}),
          type: "Image",
          uri: sanitizeDStorageUrl(attachment.item)
        } satisfies AttachmentData;
      }
      case "MediaVideo":
        return {
          coverUri: sanitizeDStorageUrl(attachment.cover),
          ...readOptionalMediaDimensions(
            attachment as { height?: number | null; width?: number | null }
          ),
          type: "Video",
          uri: sanitizeDStorageUrl(attachment.item)
        } satisfies AttachmentData;
      case "MediaAudio":
        return {
          artist: attachment.artist,
          coverUri: sanitizeDStorageUrl(attachment.cover),
          type: "Audio",
          uri: sanitizeDStorageUrl(attachment.item)
        } satisfies AttachmentData;
      default:
        return {} as AttachmentData;
    }
  });
};

export default getAttachmentsData;
