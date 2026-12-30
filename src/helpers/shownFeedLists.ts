/**
 * Feed lists that have shown their rows during this visit. Going back to one of
 * them has to paint every row at once, or the place to return to is missing. A
 * tab opened for the first time after going back is not such a list, although
 * the router still calls the page a back navigation.
 */
const shownLists = new Set<string>();

export const markFeedListShown = (listKey: string): void => {
  shownLists.add(listKey);
};

export const wasFeedListShown = (listKey: string): boolean =>
  shownLists.has(listKey);
