interface FeedListAppendResult {
  appendedCount: number;
  isAppend: boolean;
}

export const detectFeedListAppend = <T extends { id: string }>(
  prevItems: readonly T[],
  nextItems: readonly T[]
): FeedListAppendResult => {
  if (prevItems.length === 0 || nextItems.length <= prevItems.length) {
    return { appendedCount: 0, isAppend: false };
  }

  for (let index = 0; index < prevItems.length; index += 1) {
    if (prevItems[index]?.id !== nextItems[index]?.id) {
      return { appendedCount: 0, isAppend: false };
    }
  }

  return {
    appendedCount: nextItems.length - prevItems.length,
    isAppend: true
  };
};
