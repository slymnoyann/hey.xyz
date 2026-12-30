import type { HomeFeedType } from "@/data/enums";
import { resolveHomeFeedVirtuaCacheKey } from "@/helpers/navigation/captureVisibleFeedAnchor";
import {
  type BumpHomeFeedSoftRefreshOptions,
  bumpHomeFeedSoftRefresh
} from "@/store/non-persisted/home/useHomeFeedManualRefreshStore";
import { bumpPinnedHomeTabSoftRefresh } from "@/store/non-persisted/home/usePinnedHomeTabRefreshStore";

interface BumpVisibleHomeFeedSoftRefreshInput {
  activeGroupAddress: string | null;
  feedType: HomeFeedType;
  groupFeedAddress?: string | null;
}

/**
 * Soft-refresh the home list currently on screen. Built-in tabs use the
 * HomeFeedType epoch; pinned All Posts and community tabs use the pinned
 * cache-key epoch so pull-to-refresh and tab re-tap hit the same list.
 */
export const bumpVisibleHomeFeedSoftRefresh = (
  input: BumpVisibleHomeFeedSoftRefreshInput,
  options?: BumpHomeFeedSoftRefreshOptions
): void => {
  if (input.activeGroupAddress) {
    const cacheKey = resolveHomeFeedVirtuaCacheKey(input);

    if (!cacheKey) {
      return;
    }

    bumpPinnedHomeTabSoftRefresh(cacheKey);
    return;
  }

  bumpHomeFeedSoftRefresh(input.feedType, options);
};
