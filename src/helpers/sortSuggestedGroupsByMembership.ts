interface SuggestedGroupMembershipItem {
  group: { operations?: { isMember?: boolean | null } | null } | null;
}

const isJoinedSuggestedGroup = (item: SuggestedGroupMembershipItem): boolean =>
  Boolean(item.group?.operations?.isMember);

/**
 * Unjoined groups come first when the user belongs to some, but not all.
 * Catalog order is kept when they joined every group or none.
 */
export const sortSuggestedGroupsByMembership = <
  T extends SuggestedGroupMembershipItem
>(
  items: readonly T[]
): T[] => {
  if (items.length === 0) {
    return [];
  }

  let joinedCount = 0;

  for (const item of items) {
    if (isJoinedSuggestedGroup(item)) {
      joinedCount += 1;
    }
  }

  if (joinedCount === 0 || joinedCount === items.length) {
    return [...items];
  }

  const unjoined: T[] = [];
  const joined: T[] = [];

  for (const item of items) {
    if (isJoinedSuggestedGroup(item)) {
      joined.push(item);
      continue;
    }

    unjoined.push(item);
  }

  return [...unjoined, ...joined];
};
