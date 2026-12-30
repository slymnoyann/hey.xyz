import { getGroupPath } from "@/helpers/groupSlugs";

export type GroupGraphListKind = "members" | "managers";

export const parseGroupGraphListRoute = (
  pathname: string
): { address: string; kind: GroupGraphListKind } | null => {
  const match = pathname.match(/^\/g\/([^/]+)\/(members|managers)\/?$/);

  if (!match?.[1] || !match[2]) {
    return null;
  }

  return {
    address: match[1],
    kind: match[2] as GroupGraphListKind
  };
};

export const buildGroupGraphListPath = (
  groupAddress: string,
  kind: GroupGraphListKind
): string => getGroupPath(groupAddress, `/${kind}`);
