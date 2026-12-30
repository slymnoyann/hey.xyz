/**
 * Virtua cache key of the home feed currently on screen.
 *
 * Pinned All Posts and community tabs are not `HomeFeedType` values, so
 * pre-navigation capture cannot re-derive their keys from `feedType` alone.
 * The mounted home panel publishes the painted list's key here instead.
 */
let activeHomeFeedKey: string | null = null;

export const setActiveHomeFeedKey = (key: string): void => {
  activeHomeFeedKey = key;
};

export const clearActiveHomeFeedKey = (key: string): void => {
  if (activeHomeFeedKey === key) {
    activeHomeFeedKey = null;
  }
};

export const getActiveHomeFeedKey = (): string | null => activeHomeFeedKey;
