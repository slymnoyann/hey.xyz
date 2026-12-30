interface FeedListPrependResult {
  isPrepend: boolean;
  prependedCount: number;
}

export const detectFeedListPrepend = <T extends { id: string }>(
  prevItems: readonly T[],
  nextItems: readonly T[]
): FeedListPrependResult => {
  if (prevItems.length === 0 || nextItems.length <= prevItems.length) {
    return { isPrepend: false, prependedCount: 0 };
  }

  const prependedCount = nextItems.length - prevItems.length;
  const prevHeadId = prevItems[0]?.id;
  const nextHeadId = nextItems[0]?.id;

  if (!nextHeadId || nextHeadId === prevHeadId) {
    return { isPrepend: false, prependedCount: 0 };
  }

  for (let index = 0; index < prevItems.length; index++) {
    if (nextItems[index + prependedCount]?.id !== prevItems[index]?.id) {
      return { isPrepend: false, prependedCount: 0 };
    }
  }

  return { isPrepend: true, prependedCount };
};
