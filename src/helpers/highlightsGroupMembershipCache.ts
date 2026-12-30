const membershipByGroupAddress = new Map<string, boolean>();

const normalizeGroupAddress = (address: string): string =>
  address.toLowerCase();

export const readHighlightsGroupMembership = (
  address: string
): boolean | undefined =>
  membershipByGroupAddress.get(normalizeGroupAddress(address));

export const rememberHighlightsGroupMembership = (
  address: string,
  isMember: boolean
): void => {
  membershipByGroupAddress.set(normalizeGroupAddress(address), isMember);
};

export const readCachedHighlightsGroupAddresses = (): ReadonlySet<string> =>
  new Set(membershipByGroupAddress.keys());

/** Group addresses already known to include the viewer. */
export const readKnownMemberGroupAddresses = (): ReadonlySet<string> => {
  const members = new Set<string>();

  for (const [address, isMember] of membershipByGroupAddress) {
    if (isMember) {
      members.add(address);
    }
  }

  return members;
};

export const resetHighlightsGroupMembershipCache = (): void => {
  membershipByGroupAddress.clear();
};
