const HOME_GROUP_TAB_PREFIX = "group:";
export const HOME_PINNED_ALL_POSTS_ID = "all-posts";

type HomePinnedFeedKind = "all-posts" | "group";

export interface HomePinnedFeedTab {
  address: string;
  feedAddress: string;
  kind: HomePinnedFeedKind;
  name: string;
}

interface HomePinnedGroupFeedInput {
  address: string;
  feedAddress: string;
  name: string;
}

export const isHomePinnedAllPostsId = (
  value: string | null | undefined
): boolean => value?.toLowerCase() === HOME_PINNED_ALL_POSTS_ID;

export const toHomeGroupTabType = (address: string): string =>
  `${HOME_GROUP_TAB_PREFIX}${address.toLowerCase()}`;

/**
 * All-caps community names (`HEY`) read as shouting in the home tab bar.
 * Keep mixed-case names (`iPhone`, `Hey`) unchanged.
 */
export const formatPinnedGroupTabLabel = (name: string): string => {
  const trimmed = name.trim();

  if (!trimmed || !/\p{L}/u.test(trimmed) || /\p{Ll}/u.test(trimmed)) {
    return trimmed || name;
  }

  return trimmed.replace(/\S+/g, (word) => {
    const chars = [...word.toLocaleLowerCase()];
    const firstLetterIndex = chars.findIndex((char) => /\p{L}/u.test(char));

    if (firstLetterIndex < 0) {
      return word;
    }

    const firstLetter = chars[firstLetterIndex];
    if (!firstLetter) {
      return word;
    }

    chars[firstLetterIndex] = firstLetter.toLocaleUpperCase();
    return chars.join("");
  });
};

export const parseHomeGroupTabType = (type: string): string | null => {
  if (!type.startsWith(HOME_GROUP_TAB_PREFIX)) {
    return null;
  }

  const address = type.slice(HOME_GROUP_TAB_PREFIX.length).trim().toLowerCase();

  if (isHomePinnedAllPostsId(address)) {
    return HOME_PINNED_ALL_POSTS_ID;
  }

  return address.startsWith("0x") ? address : null;
};

/**
 * Home tab bar order. Guests: All posts | Discover. Signed in: Following |
 * Discover | All posts. Pinned communities always follow.
 */
export const orderHomeFeedTabs = <T>({
  allPosts,
  discover,
  following,
  groups,
  isLoggedIn
}: {
  allPosts: T | null;
  discover: T;
  following: T | null;
  groups: readonly T[];
  isLoggedIn: boolean;
}): T[] => {
  const head = isLoggedIn
    ? [following, discover, allPosts]
    : [allPosts, discover];

  return [...head.filter((tab): tab is T => tab != null), ...groups];
};

export const composeHomePinnedFeedTabs = (
  pinnedGroups: readonly HomePinnedGroupFeedInput[],
  options: { allPostsName: string; isAllPostsPinned: boolean }
): HomePinnedFeedTab[] => {
  const groupTabs: HomePinnedFeedTab[] = pinnedGroups.map((group) => ({
    address: group.address,
    feedAddress: group.feedAddress,
    kind: "group",
    name: group.name
  }));

  if (!options.isAllPostsPinned) {
    return groupTabs;
  }

  return [
    {
      address: HOME_PINNED_ALL_POSTS_ID,
      feedAddress: HOME_PINNED_ALL_POSTS_ID,
      kind: "all-posts",
      name: options.allPostsName
    },
    ...groupTabs
  ];
};
