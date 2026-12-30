import { HomeFeedType } from "@/data/enums";
import { clearFeedBodyHeightCache } from "@/helpers/feedBodyHeightCache";
import { removeFeedScrollAnchor } from "@/helpers/feedScrollAnchor";
import { runFeedScrollResetHandler } from "@/helpers/feedScrollControlRegistry";
import { homeTabVirtuaCacheKey } from "@/helpers/navigation/captureVisibleFeedAnchor";

interface ClearHomeFeedTabSoftRefreshCachesOptions {
  /** When false, soft refresh clears scroll state. Defaults to true. */
  preserveScroll?: boolean;
}

export const shouldPreserveFeedScrollOnSoftRefresh = (
  preserveScroll?: boolean
): boolean => preserveScroll !== false;

export const shouldPreserveHomeFeedSoftRefreshScroll = (
  tab: HomeFeedType,
  preserveScroll?: boolean
): boolean => {
  // For You prepends onto a long cached list. Keeping scroll parks the
  // previous first post on screen, so new posts flash then disappear.
  if (tab === HomeFeedType.ALL_POSTS) {
    return false;
  }

  return shouldPreserveFeedScrollOnSoftRefresh(preserveScroll);
};

export const clearHomeFeedTabSoftRefreshCaches = (
  tab: HomeFeedType,
  options: ClearHomeFeedTabSoftRefreshCachesOptions = {}
): void => {
  const virtuaCacheKey = homeTabVirtuaCacheKey(tab);

  if (!virtuaCacheKey) {
    return;
  }

  if (!shouldPreserveFeedScrollOnSoftRefresh(options.preserveScroll)) {
    removeFeedScrollAnchor(virtuaCacheKey);
    runFeedScrollResetHandler(virtuaCacheKey);
    clearFeedBodyHeightCache();
  }
};
