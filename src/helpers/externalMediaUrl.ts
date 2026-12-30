import { sanitizeHttpUrl } from "@/helpers/sanitizeHttpUrl";

/**
 * External Open Graph covers stay on their original URL.
 *
 * `https://ik.imagekit.io/lens/tr:…/https://…` returns 404 (web-proxy origin is
 * not attached to the lens endpoint). `media.orbapi.xyz` 302s those URLs back
 * to the original bytes and does not resize them. A same-origin `/media-proxy`
 * was removed on purpose.
 */
export const getExternalFeedImageSrc = (url: string): string => {
  const sanitized = sanitizeHttpUrl(url);

  return sanitized || url;
};
