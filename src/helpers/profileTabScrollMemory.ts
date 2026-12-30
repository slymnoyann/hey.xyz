import type { AccountFeedType } from "@/data/enums";

export const profileFeedVirtuaCacheKey = (
  viewerKey: string,
  address: string,
  tab: AccountFeedType,
  searchQuery = ""
): string => {
  const base = `window-feed:profile-${viewerKey}-${address}-${tab}`;

  if (!searchQuery) {
    return base;
  }

  return `${base}-q-${encodeURIComponent(searchQuery)}`;
};
