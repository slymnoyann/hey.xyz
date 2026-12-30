import { isFullyExcludedAddress } from "@/data/leaderboardExcludedAddresses";
import { shouldShowInHeyHomeFeed } from "@/helpers/filterVisibleHomeFeed";
import { isRepost } from "@/helpers/postHelpers";
import type { AnyPostFragment } from "@/indexer/generated";

export interface AllPostsFeedGateData {
  hubExecutedPostIds: Set<string>;
  settlementMap: Map<string, { authorWei: bigint; treasuryWei: bigint }>;
}

export interface ShouldShowInAllPostsFeedOptions {
  eligiblePremiumAuthors?: ReadonlySet<string> | null;
  feeGateData?: AllPostsFeedGateData | null;
  feeGatePending?: boolean;
  premiumGatePending?: boolean;
  requirePremiumAuthor?: boolean;
}

const isEligibleAllPostsPremiumAuthor = (
  address: string,
  eligiblePremiumAuthors?: ReadonlySet<string> | null
): boolean => Boolean(eligiblePremiumAuthors?.has(address.toLowerCase()));

export const shouldShowInAllPostsFeed = (
  post: AnyPostFragment,
  options?: ShouldShowInAllPostsFeedOptions
): boolean => {
  if (
    isRepost(post) ||
    isFullyExcludedAddress(post.author.address) ||
    !shouldShowInHeyHomeFeed(post)
  ) {
    return false;
  }

  if (options?.premiumGatePending) {
    return false;
  }

  if (
    options?.requirePremiumAuthor &&
    !isEligibleAllPostsPremiumAuthor(
      post.author.address,
      options.eligiblePremiumAuthors
    )
  ) {
    return false;
  }

  return true;
};

export const filterAllPostsFeedAnyPosts = <T extends AnyPostFragment>(
  posts: T[],
  options?: ShouldShowInAllPostsFeedOptions
): T[] => posts.filter((post) => shouldShowInAllPostsFeed(post, options));
