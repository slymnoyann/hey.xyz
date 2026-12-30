import { resolveLinkPreviewUrl } from "@/helpers/extractFirstExternalUrl";
import getPostData from "@/helpers/getPostData";
import type { PostMetadataLike } from "@/types/lensFragments";

interface PostLikeForLinkPreview {
  __typename?: string;
  metadata?: {
    __typename?: string;
    attachments?: unknown;
    content?: string | null;
    embed?: unknown;
    mintLink?: unknown;
    sharingLink?: unknown;
    txHash?: unknown;
  } | null;
  repostOf?: PostLikeForLinkPreview | null;
}

const asPostLike = (value: unknown): PostLikeForLinkPreview | null => {
  if (!value || typeof value !== "object") {
    return null;
  }

  return value as PostLikeForLinkPreview;
};

const unwrapTargetPost = (
  post: PostLikeForLinkPreview | null
): PostLikeForLinkPreview | null => {
  if (!post) {
    return null;
  }

  if (post.__typename === "Repost") {
    return post.repostOf ?? null;
  }

  return post;
};

export const resolvePostLinkPreviewUrl = (post: unknown): string | null => {
  const target = unwrapTargetPost(asPostLike(post));
  const metadata = target?.metadata;

  if (!metadata) {
    return null;
  }

  if (metadata.__typename === "MintMetadata" && metadata.mintLink) {
    return null;
  }

  if (metadata.__typename === "EmbedMetadata" && metadata.embed) {
    return null;
  }

  if (metadata.__typename === "TransactionMetadata" && metadata.txHash) {
    return null;
  }

  const postData = getPostData(metadata as PostMetadataLike);
  const attachments = postData?.attachments ?? [];
  const hasImage =
    attachments.some((attachment) => attachment.type === "Image") ||
    postData?.asset?.type === "Image";
  const hasVideo =
    attachments.some((attachment) => attachment.type === "Video") ||
    postData?.asset?.type === "Video" ||
    metadata.__typename === "LivestreamMetadata";

  if (hasImage || hasVideo) {
    return null;
  }

  const sharingLink =
    metadata.__typename === "LinkMetadata" &&
    typeof metadata.sharingLink === "string"
      ? metadata.sharingLink
      : null;

  return resolveLinkPreviewUrl(postData?.content || "", sharingLink);
};

export const resolveFeedItemLinkPreviewUrl = (item: unknown): string | null => {
  const row = asPostLike(item) as
    | (PostLikeForLinkPreview & {
        post?: unknown;
        primary?: unknown;
        timelineItem?: { primary?: unknown };
      })
    | null;

  if (!row) {
    return null;
  }

  return (
    resolvePostLinkPreviewUrl(row.post) ??
    resolvePostLinkPreviewUrl(row.primary) ??
    resolvePostLinkPreviewUrl(row.timelineItem?.primary) ??
    resolvePostLinkPreviewUrl(row)
  );
};

const resolvePostContent = (post: unknown): string | null => {
  const metadata = unwrapTargetPost(asPostLike(post))?.metadata;

  if (!metadata) {
    return null;
  }

  return getPostData(metadata as PostMetadataLike)?.content || null;
};

/** The text a feed row's post body renders (reposts resolve to the original). */
export const resolveFeedItemPostContent = (item: unknown): string | null => {
  const row = asPostLike(item) as
    | (PostLikeForLinkPreview & {
        post?: unknown;
        primary?: unknown;
        timelineItem?: { primary?: unknown };
      })
    | null;

  if (!row) {
    return null;
  }

  return (
    resolvePostContent(row.post) ??
    resolvePostContent(row.primary) ??
    resolvePostContent(row.timelineItem?.primary) ??
    resolvePostContent(row)
  );
};
