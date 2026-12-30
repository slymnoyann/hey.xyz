import { shouldShowHeyVisibleAnyPost } from "@/helpers/filterHeyVisibleAnyPosts";
import { isMutedWordFeedPost } from "@/helpers/mutedWords/isMutedWordFeedPost";
import { shouldHideV2EraV1OriginalFromFeeds } from "@/helpers/shouldHideV2EraV1OriginalFromFeeds";
import type { AllPostsFeedGateData } from "@/helpers/shouldShowInAllPostsFeed";
import type { AnyPostFragment } from "@/indexer/generated";

export { hasSocialPaymentMonetizationOnPostOrRoot } from "@/helpers/socialPaymentFeedMonetization";

interface FilterVisibleProfileFeedOptions {
  authorEarnedPairKeys?: ReadonlySet<string>;
  feeGateData?: AllPostsFeedGateData | null;
  feeGatePending?: boolean;
}

export const shouldShowInHeyProfileFeed = (
  post: AnyPostFragment,
  _options?: FilterVisibleProfileFeedOptions
): boolean =>
  shouldShowHeyVisibleAnyPost(post) &&
  !isMutedWordFeedPost(post) &&
  !shouldHideV2EraV1OriginalFromFeeds(post);

export const filterVisibleProfileFeedAnyPosts = (
  posts: AnyPostFragment[],
  options?: FilterVisibleProfileFeedOptions
): AnyPostFragment[] =>
  posts.filter((post) => shouldShowInHeyProfileFeed(post, options));
