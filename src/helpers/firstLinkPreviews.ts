import { prefetchLinkUnfurls } from "@/helpers/prefetchLinkUnfurls";
import { preloadLinkPreviewCard } from "@/helpers/preloadLinkPreviewCard";
import { resolveFeedItemLinkPreviewUrl } from "@/helpers/resolvePostLinkPreviewUrl";

/** About what fits on the first screen. */
const FIRST_ROWS = 3;

/** The links behind the cards a reader sees first in this list. */
export const firstLinkPreviewUrls = (items: readonly unknown[]): string[] =>
  items
    .slice(0, FIRST_ROWS)
    .map(resolveFeedItemLinkPreviewUrl)
    .filter((url): url is string => Boolean(url));

/** For rows that are here before their list is drawn. */
export const warmFirstLinkPreviews = (
  items: null | readonly unknown[] | undefined
): void => {
  const urls = firstLinkPreviewUrls(items ?? []);

  if (urls.length > 0) {
    void preloadLinkPreviewCard();
    prefetchLinkUnfurls(urls);
  }
};
