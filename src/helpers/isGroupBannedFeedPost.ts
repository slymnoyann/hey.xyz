import { isRepost } from "@/helpers/postHelpers";
import type { AnyPostFragment } from "@/indexer/generated";

const isBannedAddress = (
  address: string | null | undefined,
  bannedAddresses: ReadonlySet<string>
): boolean => {
  if (!address || bannedAddresses.size === 0) {
    return false;
  }

  return bannedAddresses.has(address.toLowerCase());
};

export const isGroupBannedFeedPost = (
  post: AnyPostFragment,
  bannedAddresses: ReadonlySet<string>
): boolean => {
  if (isBannedAddress(post.author.address, bannedAddresses)) {
    return true;
  }

  if (isRepost(post)) {
    return isBannedAddress(post.repostOf?.author?.address, bannedAddresses);
  }

  return false;
};
