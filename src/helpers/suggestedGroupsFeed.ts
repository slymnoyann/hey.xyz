const SUGGESTED_GROUPS_AFTER_POST_COUNT = 2;

const SUGGESTED_GROUPS_FEED_ITEM_ID = "feed-suggested-groups" as const;

export interface SuggestedGroupsFeedItem {
  id: typeof SUGGESTED_GROUPS_FEED_ITEM_ID;
  variant: "suggestedGroups";
}

export const isSuggestedGroupsFeedItem = (
  item: unknown
): item is SuggestedGroupsFeedItem =>
  typeof item === "object" &&
  item !== null &&
  "variant" in item &&
  (item as SuggestedGroupsFeedItem).variant === "suggestedGroups";

const buildSuggestedGroupsFeedItem = (): SuggestedGroupsFeedItem => ({
  id: SUGGESTED_GROUPS_FEED_ITEM_ID,
  variant: "suggestedGroups"
});

interface InjectSuggestedGroupsIntoFeedOptions<T> {
  enabled: boolean;
  isPostLikeItem: (item: T) => boolean;
}

export const injectSuggestedGroupsIntoFeed = <T extends { id: string }>(
  items: readonly T[],
  options: InjectSuggestedGroupsIntoFeedOptions<T>
): Array<T | SuggestedGroupsFeedItem> => {
  if (!options.enabled || items.length === 0) {
    return [...items];
  }

  let postCount = 0;
  let injected = false;
  const result: Array<T | SuggestedGroupsFeedItem> = [];

  for (const item of items) {
    result.push(item);

    if (injected || !options.isPostLikeItem(item)) {
      continue;
    }

    postCount += 1;

    if (postCount === SUGGESTED_GROUPS_AFTER_POST_COUNT) {
      result.push(buildSuggestedGroupsFeedItem());
      injected = true;
    }
  }

  return result;
};
