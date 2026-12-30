import { registerServerRenderReset } from "@/helpers/ssr/serverRenderState";

/**
 * Image URLs the post detail shimmer has painted (loaded) in this page view.
 *
 * The shimmer paints the post's main image from the SSR bootstrap long before
 * the full post renders, and that paint is the page's LCP. When the full post
 * then mounts, its tile must not come out even a fraction of a pixel larger,
 * or the browser records it as a new, later LCP. AttachmentImageTile reads
 * this to size an already-painted image exactly the way the shimmer did.
 */
const painted = new Set<string>();

registerServerRenderReset(() => painted.clear());

export const markShimmerImagePainted = (
  urls: Array<string | null | undefined>
): void => {
  for (const url of urls) {
    if (url) {
      painted.add(url);
    }
  }
};

/** Candidate URLs of a srcset (`url 780w, url 1000w`); commas inside URLs survive. */
export const srcSetUrls = (srcSet: string | null | undefined): string[] =>
  srcSet
    ? srcSet
        .split(/,\s+(?=\S)/)
        .map((candidate) => candidate.trim().split(/\s+/)[0])
        .filter((url): url is string => Boolean(url))
    : [];

export const wasShimmerImagePainted = (
  src: string | null | undefined,
  srcSet?: string | null
): boolean =>
  [src, ...srcSetUrls(srcSet)].some((url) => Boolean(url && painted.has(url)));
