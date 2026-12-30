import getPostData from "@/helpers/getPostData";
import type { FeedViewportTier } from "@/helpers/mobileFeedPerformance";
import { isRepost } from "@/helpers/postHelpers";
import { preloadFirstFeedLcpFromPosts } from "@/helpers/preloadFirstFeedLcpFromPosts";
import { getFeedAttachmentImageFrameHeightPx } from "@/helpers/resolveFeedMediaFrame";
import { resolvePostLcpImage } from "@/helpers/resolvePostLcpImage";
import { resolvePreparedLcpPost } from "@/helpers/resolvePreparedLcpPost";
import type { AnyPostFragment } from "@/indexer/generated";

interface PreparedDiscoverLcpOptions {
  suppressedAuthorAddresses?: ReadonlySet<string>;
  viewportWidthPx?: number;
}

const resolveFrameTier = (viewportWidthPx: number): FeedViewportTier => {
  if (viewportWidthPx < 768) {
    return "mobile";
  }

  if (viewportWidthPx < 1024) {
    return "tablet";
  }

  return "desktop";
};

/** The image Discover will paint first, after the same filters as the feed. */
export const resolvePreparedDiscoverLcpImage = (
  posts: readonly AnyPostFragment[],
  options: PreparedDiscoverLcpOptions = {}
) => {
  const prepared = resolvePreparedLcpPost(posts, options);

  if (!prepared) {
    return null;
  }

  const sources = resolvePostLcpImage(prepared);

  if (
    !sources ||
    (sources.kind !== "image" && sources.kind !== "video-poster")
  ) {
    return null;
  }

  return sources;
};

/** Start the ImageKit request for the post the first frame will actually show. */
export const preloadPreparedDiscoverLcp = (
  posts: readonly AnyPostFragment[],
  options: PreparedDiscoverLcpOptions = {}
): void => {
  const prepared = resolvePreparedLcpPost(posts, options);

  preloadFirstFeedLcpFromPosts(prepared ? [prepared] : []);
};

/**
 * Pixel height of that same image in the feed column.
 * The home shimmer uses it for one slot so the swap does not resize the row.
 */
export const readPreparedLcpFrameHeightPx = (
  posts: readonly AnyPostFragment[],
  viewportWidthPx?: number
): number | null => {
  const prepared = resolvePreparedLcpPost(posts);

  if (!prepared) {
    return null;
  }

  const target = isRepost(prepared) ? prepared.repostOf : prepared;
  const asset = getPostData(target?.metadata)?.asset;

  if (
    !asset ||
    (asset.type !== "Image" && asset.type !== "Video") ||
    !asset.width ||
    !asset.height
  ) {
    return null;
  }

  const width =
    viewportWidthPx ??
    (typeof window !== "undefined" ? window.innerWidth : 390);
  const tier = resolveFrameTier(width);

  return getFeedAttachmentImageFrameHeightPx(
    tier,
    1,
    { height: asset.height, width: asset.width },
    "feed",
    width
  );
};
