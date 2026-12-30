import { PLACEHOLDER_IMAGE } from "@/data/constants";
import { sanitizeMediaDimension } from "@/helpers/sanitizeMediaDimension";
import type { PostMetadataLike } from "@/types/lensFragments";
import type { AttachmentData, MetadataAsset } from "@/types/misc";
import getAttachmentsData from "./getAttachmentsData";
import sanitizeDStorageUrl from "./sanitizeDStorageUrl";

const readMediaDimensions = (
  media: { height?: number | null; width?: number | null } | null | undefined
): { height?: number; width?: number } => ({
  height: sanitizeMediaDimension(media?.height),
  width: sanitizeMediaDimension(media?.width)
});

const getPostData = (
  metadata: PostMetadataLike | null | undefined
): {
  asset?: MetadataAsset;
  attachments?: AttachmentData[];
  content?: string;
  title?: string;
} | null => {
  if (!metadata?.__typename) {
    return null;
  }

  switch (metadata.__typename) {
    case "ArticleMetadata":
      return {
        attachments: getAttachmentsData(metadata.attachments),
        content: metadata.content,
        title:
          "title" in metadata && typeof metadata.title === "string"
            ? metadata.title
            : undefined
      };
    case "ThreeDMetadata":
    case "LinkMetadata":
    case "EmbedMetadata":
    case "EventMetadata":
    case "TransactionMetadata":
    case "MintMetadata":
    case "LivestreamMetadata":
    case "CheckingInMetadata":
    case "SpaceMetadata":
      return {
        attachments: getAttachmentsData(metadata.attachments),
        content: metadata.content
      };
    case "TextOnlyMetadata":
    case "StoryMetadata":
      return { content: metadata.content };
    case "ImageMetadata": {
      const image = metadata.image as
        | {
            altTag?: string | null;
            height?: number | null;
            item?: string | null;
            width?: number | null;
          }
        | null
        | undefined;
      const imageItem =
        image && typeof image.item === "string" ? image.item : "";
      const imageAltTag =
        image && typeof image.altTag === "string" ? image.altTag.trim() : "";

      return {
        asset: imageItem
          ? {
              ...readMediaDimensions(image),
              ...(imageAltTag ? { alt: imageAltTag } : {}),
              type: "Image",
              uri: sanitizeDStorageUrl(imageItem)
            }
          : undefined,
        attachments: getAttachmentsData(metadata.attachments),
        content: metadata.content
      };
    }
    case "AudioMetadata": {
      const audioAttachments = getAttachmentsData(metadata.attachments)[0];
      const audio = metadata.audio as
        | {
            artist?: string | null;
            cover?: string | null;
            item?: string | null;
          }
        | null
        | undefined;
      const audioItem =
        (typeof audio?.item === "string" ? audio.item : "") ||
        audioAttachments?.uri ||
        "";

      return {
        asset: audioItem
          ? {
              artist: audio?.artist ?? audioAttachments?.artist ?? undefined,
              cover: sanitizeDStorageUrl(
                audio?.cover || audioAttachments?.coverUri || PLACEHOLDER_IMAGE
              ),
              title: metadata.title || "Untitled",
              type: "Audio",
              uri: sanitizeDStorageUrl(audioItem)
            }
          : undefined,
        content: metadata.content
      };
    }
    case "VideoMetadata": {
      const videoAttachments = getAttachmentsData(metadata.attachments)[0];
      const videoMedia = (metadata.video ?? null) as {
        cover?: string | null;
        duration?: number | null;
        durationSeconds?: number | null;
        height?: number | null;
        item?: string | null;
        width?: number | null;
      } | null;
      const durationSeconds =
        typeof videoMedia?.durationSeconds === "number" &&
        videoMedia.durationSeconds > 0
          ? videoMedia.durationSeconds
          : typeof videoMedia?.duration === "number" && videoMedia.duration > 0
            ? videoMedia.duration
            : undefined;
      const videoItem =
        (typeof videoMedia?.item === "string" ? videoMedia.item : "") ||
        videoAttachments?.uri ||
        "";

      return {
        asset: videoItem
          ? {
              cover: sanitizeDStorageUrl(
                videoMedia?.cover || videoAttachments?.coverUri
              ),
              ...readMediaDimensions(videoMedia),
              ...(durationSeconds != null ? { durationSeconds } : {}),
              type: "Video",
              uri: sanitizeDStorageUrl(videoItem)
            }
          : undefined,
        content: metadata.content
      };
    }
    default:
      return null;
  }
};

export default getPostData;
