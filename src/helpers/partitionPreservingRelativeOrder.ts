/** Moves matching rows to the end without changing anyone else's order. */
export const partitionPreservingRelativeOrder = <T>(
  items: readonly T[],
  isSuppressed: (item: T) => boolean
): T[] => {
  let suppressedCount = 0;

  for (const item of items) {
    if (isSuppressed(item)) {
      suppressedCount += 1;
    }
  }

  if (suppressedCount === 0 || suppressedCount === items.length) {
    return items as T[];
  }

  const head: T[] = [];
  const tail: T[] = [];

  for (const item of items) {
    if (isSuppressed(item)) {
      tail.push(item);
      continue;
    }

    head.push(item);
  }

  return head.concat(tail);
};
