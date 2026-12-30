import { AccountFeedType } from "@/data/enums";

export const ACCOUNT_FEED_TAB_QUERY_KEY = "tab";

const ACCOUNT_FEED_TAB_QUERY_VALUES: Record<AccountFeedType, string> = {
  [AccountFeedType.Collects]: "collects",
  [AccountFeedType.Feed]: "feed",
  [AccountFeedType.Media]: "media",
  [AccountFeedType.Replies]: "replies"
};

const QUERY_TO_ACCOUNT_FEED_TAB = Object.fromEntries(
  Object.entries(ACCOUNT_FEED_TAB_QUERY_VALUES).map(([type, query]) => [
    query,
    type as AccountFeedType
  ])
) as Record<string, AccountFeedType>;

export const accountFeedTabToQuery = (feedType: AccountFeedType): string =>
  ACCOUNT_FEED_TAB_QUERY_VALUES[feedType];

export const parseAccountFeedTabFromQuery = (
  value: string | null
): AccountFeedType | null => {
  if (!value) {
    return null;
  }

  return QUERY_TO_ACCOUNT_FEED_TAB[value.toLowerCase()] ?? null;
};
