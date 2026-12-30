import { HomeFeedType } from "@/data/enums";

export const HOME_FEED_TAB_QUERY_KEY = "tab";

const HOME_FEED_TAB_QUERY_VALUES: Record<HomeFeedType, string> = {
  [HomeFeedType.ALL_POSTS]: "for-you",
  [HomeFeedType.FOLLOWING]: "following",
  [HomeFeedType.HIGHLIGHTS]: "highlights"
};

const QUERY_TO_HOME_FEED_TAB: Record<string, HomeFeedType> = {
  "all-posts": HomeFeedType.ALL_POSTS,
  following: HomeFeedType.FOLLOWING,
  "for-you": HomeFeedType.ALL_POSTS,
  highlights: HomeFeedType.HIGHLIGHTS
};

export const homeFeedTabToQuery = (feedType: HomeFeedType): string =>
  HOME_FEED_TAB_QUERY_VALUES[feedType];

export const parseHomeFeedTabFromQuery = (
  value: string | null
): HomeFeedType | null => {
  if (!value) {
    return null;
  }

  return QUERY_TO_HOME_FEED_TAB[value.toLowerCase()] ?? null;
};
