import getPostData from "@/helpers/getPostData";
import { isRepost } from "@/helpers/postHelpers";
import { resolvePostLinkPreviewUrl } from "@/helpers/resolvePostLinkPreviewUrl";
import type { AnyPostFragment } from "@/indexer/generated";

export const postHasFeedVisualMedia = (post: AnyPostFragment): boolean => {
  const target = isRepost(post) ? post.repostOf : post;

  if (!target || target.isDeleted) {
    return false;
  }

  const metadata = target.metadata ?? null;
  const postData = metadata ? getPostData(metadata) : null;
  const assetType = postData?.asset?.type;
  const attachments = postData?.attachments ?? [];

  if (assetType === "Image" || assetType === "Video" || assetType === "Audio") {
    return true;
  }

  if (
    attachments.some(
      (attachment) =>
        attachment.type === "Image" ||
        attachment.type === "Video" ||
        attachment.type === "Audio"
    )
  ) {
    return true;
  }

  return metadata?.__typename === "LivestreamMetadata";
};

/**
 * Feed `content-visibility` uses a 240px fallback on text rows. OG / embed
 * cards are ~2× that, and underestimating them makes the row skip/unskip in a
 * height loop. Those rows use the 600px visual placeholder instead.
 */
export const postUsesTallFeedCardPlaceholder = (
  post: AnyPostFragment
): boolean => {
  if (postHasFeedVisualMedia(post)) {
    return true;
  }

  const target = isRepost(post) ? post.repostOf : post;
  const metadata = target?.metadata;

  if (
    metadata?.__typename === "EmbedMetadata" &&
    "embed" in metadata &&
    Boolean(metadata.embed)
  ) {
    return true;
  }

  return Boolean(resolvePostLinkPreviewUrl(post));
};
