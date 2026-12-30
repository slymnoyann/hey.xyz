import {
  prefetchFeedImage,
  preloadFeedAttachmentLcpImage,
  preloadFeedLcpImage
} from "@/helpers/feedLcpImage";
import { isGifAttachmentUri } from "@/helpers/feedMediaUrl";
import getPostData from "@/helpers/getPostData";
import { isRepost } from "@/helpers/postHelpers";
import { resolvePostLcpImage } from "@/helpers/resolvePostLcpImage";
import sanitizeDStorageUrl from "@/helpers/sanitizeDStorageUrl";
import { warmLinkPreviewLcp } from "@/helpers/warmLinkPreviewLcp";
import type { AnyPostFragment } from "@/indexer/generated";

const toHttpUrl = (uri?: string | null): string | undefined => {
  if (!uri?.trim()) {
    return undefined;
  }

  const sanitized = sanitizeDStorageUrl(uri);
  return /^https?:\/\//.test(sanitized) ? sanitized : undefined;
};

const resolveGifLcpSrc = (post: AnyPostFragment): string | undefined => {
  const target = isRepost(post) ? post.repostOf : post;

  if (!target || target.__typename !== "Post") {
    return undefined;
  }

  const postData = getPostData(target.metadata);
  const uri =
    postData?.asset?.type === "Image"
      ? toHttpUrl(postData.asset.uri)
      : postData?.attachments?.find((item) => item.type === "Image")
        ? toHttpUrl(
            postData.attachments.find((item) => item.type === "Image")?.uri
          )
        : undefined;

  if (!uri || !isGifAttachmentUri(uri)) {
    return undefined;
  }

  return uri;
};

const EXTRA_GIF_PREFETCH_COUNT = 2;

/** Preload the first feed image URL from ordered hydrated posts (final LCP candidate). */
export const preloadFirstFeedLcpFromPosts = (
  posts: readonly AnyPostFragment[]
): void => {
  let hasPreloadedLcp = false;
  let extraGifPrefetches = 0;

  for (const post of posts) {
    const gifSrc = resolveGifLcpSrc(post);

    if (gifSrc) {
      if (!hasPreloadedLcp) {
        preloadFeedLcpImage(gifSrc);
        hasPreloadedLcp = true;
        continue;
      }

      if (extraGifPrefetches < EXTRA_GIF_PREFETCH_COUNT) {
        prefetchFeedImage(gifSrc);
        extraGifPrefetches += 1;
      }

      if (extraGifPrefetches >= EXTRA_GIF_PREFETCH_COUNT) {
        return;
      }

      continue;
    }

    if (hasPreloadedLcp) {
      continue;
    }

    const sources = resolvePostLcpImage(post);

    if (!sources) {
      continue;
    }

    if (sources.kind === "link-preview") {
      void warmLinkPreviewLcp(sources.linkPreviewUrl);
      hasPreloadedLcp = true;
      continue;
    }

    if (sources.kind !== "image") {
      continue;
    }

    preloadFeedAttachmentLcpImage(sources.mobileSrc, sources.desktopSrc);
    hasPreloadedLcp = true;
  }
};
