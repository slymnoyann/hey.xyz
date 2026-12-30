import { TRANSFORMS } from "@/data/constants";
import { getFeedAttachmentImageSrc } from "@/helpers/feedMediaUrl";
import getPostData from "@/helpers/getPostData";
import imageKit from "@/helpers/imageKit";
import { isRepost } from "@/helpers/postHelpers";
import { resolvePostLinkPreviewUrl } from "@/helpers/resolvePostLinkPreviewUrl";
import sanitizeDStorageUrl from "@/helpers/sanitizeDStorageUrl";
import type { AnyPostFragment } from "@/indexer/generated";

export type PostLcpImageSources =
  | {
      desktopSrc: string;
      kind: "image" | "video-poster";
      mobileSrc: string;
    }
  | {
      kind: "link-preview";
      linkPreviewUrl: string;
    };

const toHttpUrl = (uri?: string | null): string | undefined => {
  if (!uri?.trim()) {
    return undefined;
  }

  const sanitized = sanitizeDStorageUrl(uri);
  return /^https?:\/\//.test(sanitized) ? sanitized : undefined;
};

/** Primary on-page LCP image URL for post detail (matches Attachments/LazyVideo). */
export const resolvePostLcpImage = (
  post: AnyPostFragment | null | undefined
): PostLcpImageSources | null => {
  if (!post) {
    return null;
  }

  const targetPost = isRepost(post) ? post.repostOf : post;
  if (!targetPost) {
    return null;
  }

  const postData = getPostData(targetPost.metadata);

  if (postData?.asset?.type === "Image") {
    const uri = toHttpUrl(postData.asset.uri);
    if (!uri) {
      return null;
    }

    return {
      desktopSrc: getFeedAttachmentImageSrc(uri, TRANSFORMS.ATTACHMENT_FEED),
      kind: "image",
      mobileSrc: getFeedAttachmentImageSrc(
        uri,
        TRANSFORMS.ATTACHMENT_FEED_MOBILE
      )
    };
  }

  const imageAttachment = postData?.attachments?.find(
    (attachment) => attachment.type === "Image" && toHttpUrl(attachment.uri)
  );
  if (imageAttachment?.uri) {
    const uri = toHttpUrl(imageAttachment.uri);
    if (!uri) {
      return null;
    }

    return {
      desktopSrc: getFeedAttachmentImageSrc(uri, TRANSFORMS.ATTACHMENT_FEED),
      kind: "image",
      mobileSrc: getFeedAttachmentImageSrc(
        uri,
        TRANSFORMS.ATTACHMENT_FEED_MOBILE
      )
    };
  }

  if (postData?.asset?.type === "Video") {
    const cover = toHttpUrl(postData.asset.cover);
    if (!cover) {
      return null;
    }

    return {
      desktopSrc: imageKit(cover, TRANSFORMS.ATTACHMENT_FEED),
      kind: "video-poster",
      mobileSrc: imageKit(cover, TRANSFORMS.ATTACHMENT_FEED_MOBILE)
    };
  }

  if (postData?.asset?.type === "Audio") {
    const cover = toHttpUrl(postData.asset.cover);
    if (!cover) {
      return null;
    }

    return {
      desktopSrc: imageKit(cover, TRANSFORMS.ATTACHMENT_FEED),
      kind: "video-poster",
      mobileSrc: imageKit(cover, TRANSFORMS.ATTACHMENT_FEED_MOBILE)
    };
  }

  const linkPreviewUrl = resolvePostLinkPreviewUrl(post);

  if (linkPreviewUrl) {
    return {
      kind: "link-preview",
      linkPreviewUrl
    };
  }

  return null;
};

export default resolvePostLcpImage;
