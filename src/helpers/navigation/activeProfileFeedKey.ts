/**
 * The virtua cache key of the profile feed the viewer is currently looking at.
 *
 * Pre-navigation capture used to re-derive this key from the URL, which only
 * works for `/account/:address`. Profile links are `/u/:username`, where the
 * address is not in the path, so capture silently skipped and scroll restore
 * had nothing to read. The mounted feed is the authority for its own key, so it
 * publishes it here instead.
 */
let activeProfileFeedKey: string | null = null;

export const setActiveProfileFeedKey = (key: string): void => {
  activeProfileFeedKey = key;
};

export const clearActiveProfileFeedKey = (key: string): void => {
  if (activeProfileFeedKey === key) {
    activeProfileFeedKey = null;
  }
};

export const getActiveProfileFeedKey = (): string | null =>
  activeProfileFeedKey;
