import { HIDDEN_GROUP_ADDRESSES } from "@/data/hiddenGroups";

const hiddenAddresses: ReadonlySet<string> = new Set(
  HIDDEN_GROUP_ADDRESSES.map((address) => address.toLowerCase())
);

export const isHiddenGroup = (address: string): boolean =>
  hiddenAddresses.has(address.toLowerCase());

export const withoutHiddenGroups = <T extends { address: string }>(
  groups: readonly T[]
): T[] => groups.filter((group) => !isHiddenGroup(group.address));
