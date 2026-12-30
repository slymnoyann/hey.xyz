import { LENS_MEDIA_SNAPSHOT_URL, TRANSFORMS } from "@/data/constants";
import imageKit from "@/helpers/imageKit";

const GIF_URI_PATTERN = /\.gif(?:$|\?|#)/i;

export const isGifAttachmentUri = (uri: string | undefined | null): boolean => {
  if (!uri) {
    return false;
  }

  return GIF_URI_PATTERN.test(uri) || /giphy\.com\/media\//i.test(uri);
};

export const isGifAttachment = (input: {
  mimeType?: string | null;
  previewUri?: string | null;
  uri?: string | null;
}): boolean => {
  if (input.mimeType && /gif/i.test(input.mimeType)) {
    return true;
  }

  return isGifAttachmentUri(input.uri) || isGifAttachmentUri(input.previewUri);
};

/**
 * Lens answers GIF items as ImageKit snapshots with its width transform baked
 * in (`…/lens/tr:w-1000/<file>.gif`). ImageKit upscales: a 480×270 GIF came
 * back as 1000×562 and 11.2 MB instead of its 3.4 MB original, on screen at
 * 300 px. `c-at_max` is ImageKit's shrink-only mode: large GIFs still come
 * down to the transform width, small ones keep their own pixels. Frames and
 * animation are untouched. `q-60` halves the bytes (1.2 MB to 0.6 MB). One URL for every caller (tile, preload, prefetch,
 * lightbox) so a GIF is never fetched twice; non-snapshot URLs pass through.
 */
export const getFeedGifDisplayUri = (uri: string): string => {
  if (!uri.startsWith(`${LENS_MEDIA_SNAPSHOT_URL}/`)) {
    return uri;
  }

  const segments = uri.split("/");
  const transformIndex = segments.findIndex((segment) =>
    segment.startsWith("tr:")
  );

  if (transformIndex === -1) {
    return uri;
  }

  const transform = segments[transformIndex];

  if (/(?:^tr:|,)c-at_max,q-60(?:,|$)/.test(transform)) {
    return uri;
  }

  segments[transformIndex] = `${transform.replace(
    /,c-at_max(?=,|$)/,
    ""
  )},c-at_max,q-60`;

  return segments.join("/");
};

export const getFeedAttachmentImageSrc = (
  uri: string,
  transform: string
): string => {
  if (isGifAttachmentUri(uri)) {
    return getFeedGifDisplayUri(uri);
  }

  return imageKit(uri, transform);
};

export const getFeedAttachmentLqipSrc = (uri: string): string | undefined => {
  if (!uri || isGifAttachmentUri(uri)) {
    return undefined;
  }

  const lqip = imageKit(uri, TRANSFORMS.ATTACHMENT_FEED_LQIP);
  return lqip || undefined;
};
