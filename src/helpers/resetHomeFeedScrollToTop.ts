import type { HomeFeedType } from "@/data/enums";
import { removeFeedScrollAnchor } from "@/helpers/feedScrollAnchor";
import { homeTabVirtuaCacheKey } from "@/helpers/navigation/captureVisibleFeedAnchor";

const syncScrollElementToTop = (scrollElement: HTMLElement | null): void => {
  if (scrollElement) {
    scrollElement.scrollTop = 0;
    return;
  }

  window.scrollTo({ behavior: "auto", top: 0 });
};

export const resetHomeFeedScrollToTop = (
  tab: HomeFeedType,
  scrollElement: HTMLElement | null,
  virtuaCacheKey?: string | null
): void => {
  const cacheKey =
    typeof virtuaCacheKey === "string"
      ? virtuaCacheKey
      : homeTabVirtuaCacheKey(tab);

  syncScrollElementToTop(scrollElement);

  // Drop the saved restore position too, or a later POP lands back where the
  // reader was before they asked for the top.
  if (cacheKey) {
    removeFeedScrollAnchor(cacheKey);
  }

  requestAnimationFrame(() => {
    syncScrollElementToTop(scrollElement);
  });
};
