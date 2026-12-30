export const buildFeedItemsFingerprint = (
  feedItems: ReadonlyArray<{ id: string }>
): string => {
  if (!feedItems.length) {
    return "0";
  }

  const firstId = feedItems[0]?.id ?? "";
  const lastId = feedItems[feedItems.length - 1]?.id ?? "";

  return `${feedItems.length}:${firstId}:${lastId}`;
};
