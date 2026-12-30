import { PLACEHOLDER_IMAGE } from "@/data/constants";
import getPostData from "@/helpers/getPostData";
import type { PostMetadataLike } from "@/types/lensFragments";

interface NotificationPreviewMedia {
  alt: string;
  /** Its cover stands still: the row says there is more to see. */
  isVideo?: boolean;
  uri: string;
}

const getNotificationPreviewMedia = (
  metadata: PostMetadataLike | null | undefined
): NotificationPreviewMedia | null => {
  if (!metadata) {
    return null;
  }

  const postData = getPostData(metadata);

  if (!postData) {
    return null;
  }

  if (postData.asset?.type === "Image" && postData.asset.uri) {
    return { alt: "Post media", uri: postData.asset.uri };
  }

  if (postData.asset?.type === "Video") {
    // A film without a cover has no picture to show in its place.
    const uri = postData.asset.cover;

    if (uri) {
      return { alt: "Post media", isVideo: true, uri };
    }
  }

  if (postData.asset?.type === "Audio" && postData.asset.cover) {
    return { alt: "Post media", uri: postData.asset.cover };
  }

  const firstAttachment = postData.attachments?.[0];

  if (firstAttachment?.type === "Image" && firstAttachment.uri) {
    return { alt: "Post media", uri: firstAttachment.uri };
  }

  if (firstAttachment?.type === "Video") {
    const uri = firstAttachment.coverUri;

    if (uri) {
      return { alt: "Post media", isVideo: true, uri };
    }
  }

  if (firstAttachment?.type === "Audio") {
    const uri = firstAttachment.coverUri || PLACEHOLDER_IMAGE;

    return { alt: "Post media", uri };
  }

  return null;
};

export default getNotificationPreviewMedia;
