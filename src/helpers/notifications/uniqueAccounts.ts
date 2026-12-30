/** Each account once, in the order they came: one person can act twice. */
export const uniqueAccounts = <T extends { address?: string | null }>(
  accounts: readonly (T | null | undefined)[]
): T[] => {
  const seen = new Set<string>();

  return accounts.filter((account): account is T => {
    const address = account?.address?.toLowerCase();

    if (!address || seen.has(address)) {
      return false;
    }

    seen.add(address);

    return true;
  });
};
