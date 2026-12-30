import type { SharePayload } from "@/helpers/getShareChannels";
import { getGroupPath } from "@/helpers/groupSlugs";
import {
  markdownToPlainText,
  truncatePlainTextForShare
} from "@/helpers/markdownToPlainText";
import { readOriginForRender } from "@/helpers/ssr/serverOrigin";
import type { GroupFragment } from "@/indexer/generated";

interface GroupShareCopy {
  description?: string | null;
  name?: string | null;
}

const buildGroupShareUrl = (address: string): string => {
  return `${readOriginForRender()}${getGroupPath(address)}`;
};

const buildGroupShareText = (
  fallbackName: string,
  description: string
): string => {
  if (description) {
    return truncatePlainTextForShare(description);
  }

  return `${fallbackName} on Hey`;
};

export const buildGroupSharePayload = (
  group: Pick<GroupFragment, "address" | "metadata">,
  copy?: GroupShareCopy | null
): SharePayload => {
  const name =
    copy?.name?.trim() || group.metadata?.name?.trim() || group.address;
  const rawDescription =
    copy?.description?.trim() || group.metadata?.description?.trim() || "";
  const description = rawDescription
    ? markdownToPlainText(rawDescription).trim()
    : "";

  return {
    text: buildGroupShareText(name, description),
    title: `${name} • Hey`,
    url: buildGroupShareUrl(group.address)
  };
};
