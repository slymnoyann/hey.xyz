import {
  preloadFeedLcpImage,
  reserveFeedLcpForLinkPreview
} from "@/helpers/feedLcpImage";
import { fetchLinkUnfurl } from "@/helpers/linkUnfurl";

export interface WarmedLinkPreviewLcp {
  thumbnailUrl: string;
}

/**
 * Unfurl the first painted link-preview post and preload that exact thumbnail
 * URL. The cover `<img src>` must stay identical — no second sized candidate.
 */
export const warmLinkPreviewLcp = async (
  linkPreviewUrl: string,
  signal?: AbortSignal
): Promise<WarmedLinkPreviewLcp | null> => {
  if (!linkPreviewUrl) {
    return null;
  }

  reserveFeedLcpForLinkPreview();

  try {
    const payload = await fetchLinkUnfurl(linkPreviewUrl, signal);
    const thumbnailUrl = payload?.thumbnail_url?.trim() || "";

    if (!thumbnailUrl) {
      return null;
    }

    preloadFeedLcpImage(thumbnailUrl);

    return { thumbnailUrl };
  } catch {
    return null;
  }
};

export default warmLinkPreviewLcp;
