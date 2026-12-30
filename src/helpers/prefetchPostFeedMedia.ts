import { TRANSFORMS } from "@/data/constants";
import { prefetchFeedImage } from "@/helpers/feedLcpImage";
import {
  getFeedAttachmentImageSrc,
  getFeedAttachmentLqipSrc
} from "@/helpers/feedMediaUrl";
import getPostData from "@/helpers/getPostData";
import imageKit from "@/helpers/imageKit";
import { isRepost } from "@/helpers/postHelpers";
import sanitizeDStorageUrl from "@/helpers/sanitizeDStorageUrl";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import type { AnyPostFragment } from "@/indexer/generated";

const toHttpUrl = (uri?: string | null): string | undefined => {
  if (!uri?.trim()) {
    return undefined;
  }

  const sanitized = sanitizeDStorageUrl(uri);
  return /^https?:\/\//.test(sanitized) ? sanitized : undefined;
};

const preferMobileViewport = (): boolean =>
  typeof window !== "undefined" && window.innerWidth < 640;

/** Idle-warm feed-sized attachment bytes for a post about to be opened. */
export const prefetchPostFeedMedia = (post: AnyPostFragment): void => {
  const target = isRepost(post) ? post.repostOf : post;

  if (!target) {
    return;
  }

  const postData = getPostData(target.metadata);
  const transform = preferMobileViewport()
    ? TRANSFORMS.ATTACHMENT_FEED_MOBILE
    : TRANSFORMS.ATTACHMENT_FEED;
  const urls: string[] = [];

  const pushImage = (uri?: string | null) => {
    const httpUri = toHttpUrl(uri);

    if (!httpUri) {
      return;
    }

    const lqip = getFeedAttachmentLqipSrc(httpUri);
    if (lqip) {
      urls.push(lqip);
    }

    urls.push(getFeedAttachmentImageSrc(httpUri, transform));
  };

  if (postData?.asset?.type === "Image") {
    pushImage(postData.asset.uri);
  }

  if (postData?.asset?.type === "Video" || postData?.asset?.type === "Audio") {
    const cover = toHttpUrl(postData.asset.cover);
    if (cover) {
      urls.push(imageKit(cover, transform));
    }
  }

  for (const attachment of postData?.attachments ?? []) {
    if (attachment.type === "Image") {
      pushImage(attachment.uri);
    }
  }

  if (urls.length === 0) {
    return;
  }

  scheduleIdle(() => {
    for (const url of urls.slice(0, 4)) {
      prefetchFeedImage(url);
    }
  });
};

const BELOW_FOLD_FEED_MEDIA_START = 3;
const BELOW_FOLD_FEED_MEDIA_COUNT = 4;

/**
 * After first feed paint, idle-warm attachment bytes for the next few rows
 * (past the first 3 eager LCP/eager slots). Uses prefetch, not preload.
 */
export const idlePrefetchBelowFoldFeedMedia = (
  posts: readonly AnyPostFragment[]
): (() => void) | undefined => {
  if (posts.length <= BELOW_FOLD_FEED_MEDIA_START) {
    return undefined;
  }

  return scheduleIdle(
    () => {
      const slice = posts.slice(
        BELOW_FOLD_FEED_MEDIA_START,
        BELOW_FOLD_FEED_MEDIA_START + BELOW_FOLD_FEED_MEDIA_COUNT
      );

      for (const post of slice) {
        prefetchPostFeedMedia(post);
      }
    },
    { delayMs: 1500, timeoutMs: 2000 }
  );
};
