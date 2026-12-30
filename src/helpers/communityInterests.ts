import { listSuggestedGroupCatalogAddresses } from "@/data/suggestedGroupCatalog";
import { isHiddenGroup } from "@/helpers/hiddenGroups";
export const interestOptions = listSuggestedGroupCatalogAddresses().filter(
  (address) => !isHiddenGroup(address)
);
export const normalizeInterests = (raw: unknown): string[] =>
  Array.isArray(raw)
    ? [
        ...new Set(
          raw.filter(
            (entry) =>
              typeof entry === "string" && interestOptions.includes(entry)
          )
        )
      ].slice(0, 3)
    : [];
const storageKey = (account: string) =>
  `hey:interests:${account.toLowerCase()}`;
export const readInterests = (account: string): string[] | null => {
  try {
    const value = localStorage.getItem(storageKey(account));
    return value === null ? null : normalizeInterests(JSON.parse(value));
  } catch {
    return null;
  }
};
export const saveInterests = (account: string, selected: string[]) => {
  try {
    localStorage.setItem(
      storageKey(account),
      JSON.stringify(normalizeInterests(selected))
    );
  } catch {
    return;
  }
};
