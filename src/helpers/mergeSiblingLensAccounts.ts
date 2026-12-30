import type { AccountFragment } from "@/indexer/generated";

export const mergeSiblingLensAccounts = (
  currentAccountAddress: string,
  ownedByAccounts: readonly AccountFragment[],
  resolvedWeb3BioAccounts: readonly AccountFragment[]
): AccountFragment[] => {
  const exclude = currentAccountAddress.toLowerCase();
  const byAddress = new Map<string, AccountFragment>();

  for (const account of [...ownedByAccounts, ...resolvedWeb3BioAccounts]) {
    const key = account.address.toLowerCase();

    if (key === exclude || byAddress.has(key)) {
      continue;
    }

    byAddress.set(key, account);
  }

  return Array.from(byAddress.values());
};
