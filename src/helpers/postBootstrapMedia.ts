import { DEFAULT_AVATAR, TRANSFORMS } from "@/data/constants";
import { getFeedAttachmentImageSrc } from "@/helpers/feedMediaUrl";
import imageKit from "@/helpers/imageKit";
import sanitizeDStorageUrl from "@/helpers/sanitizeDStorageUrl";

/** ImageKit transform matching Shimmer / PostDetailNavFallback avatars. */
const BOOTSTRAP_AVATAR_TRANSFORM = TRANSFORMS.AVATAR_SMALL;

export const resolveBootstrapAvatar = (
  picture?: string
): string | undefined => {
  if (!picture?.trim()) {
    return undefined;
  }

  const sanitized = sanitizeDStorageUrl(picture);
  if (!sanitized || sanitized === DEFAULT_AVATAR) {
    return undefined;
  }

  return imageKit(sanitized, BOOTSTRAP_AVATAR_TRANSFORM);
};

export const resolveBootstrapLcpSources = (
  image?: string
): { desktopSrc: string; mobileSrc: string } | null => {
  if (!image?.trim()) {
    return null;
  }

  const sanitized = sanitizeDStorageUrl(image);
  if (!sanitized || !/^https?:\/\//.test(sanitized)) {
    return null;
  }

  return {
    desktopSrc: getFeedAttachmentImageSrc(
      sanitized,
      TRANSFORMS.ATTACHMENT_FEED
    ),
    mobileSrc: getFeedAttachmentImageSrc(
      sanitized,
      TRANSFORMS.ATTACHMENT_FEED_MOBILE
    )
  };
};
