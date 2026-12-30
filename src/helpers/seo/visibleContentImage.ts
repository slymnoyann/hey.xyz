import { SITE_URL, TRANSFORMS } from "@/data/constants";
import { getFeedAttachmentImageSrc } from "@/helpers/feedMediaUrl";
import sanitizeDStorageUrl from "@/helpers/sanitizeDStorageUrl";

/** Desktop post-detail / feed attachment transform — Googlebot's default viewport. */
export const VISIBLE_CONTENT_IMAGE_TRANSFORM = TRANSFORMS.ATTACHMENT_FEED;

const IMAGE_LICENSE_PATH = "/copyright";

/**
 * Credit line shown under an attachment and reused as JSON-LD `creditText`.
 * The site name is in the surrounding UI already, so repeating "on Hey" after
 * every handle only lengthens the line.
 */
export const buildImageCreditText = (
  name?: string | null,
  username?: string | null
): string => {
  const trimmedName = name?.trim() ?? "";
  const trimmedUsername = username?.trim().replace(/^@/, "") ?? "";

  if (trimmedUsername) {
    return `${trimmedName || trimmedUsername} (@${trimmedUsername})`;
  }

  if (trimmedName) {
    return trimmedName;
  }

  return "Hey";
};

export const buildImageLicenseUrl = (): string =>
  `${SITE_URL}${IMAGE_LICENSE_PATH}`;

export const buildVisibleContentImageUrl = (
  uri?: string | null
): string | undefined => {
  if (!uri?.trim()) {
    return undefined;
  }

  const sanitized = sanitizeDStorageUrl(uri);
  if (!sanitized || !/^https?:\/\//.test(sanitized)) {
    return undefined;
  }

  return getFeedAttachmentImageSrc(sanitized, VISIBLE_CONTENT_IMAGE_TRANSFORM);
};
