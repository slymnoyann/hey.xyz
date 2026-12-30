import { postHasPollAction } from "@/helpers/pollActionDetect";
import { isCommentPost, isRepost } from "@/helpers/postHelpers";
import { isSocialPaymentPostRuleV2Address } from "@/helpers/socialPaymentPostRuleLookup";
import type { AnyPostFragment, PostFragment } from "@/indexer/generated";

/** Current V2 `SocialPaymentPostRuleV2` creation block on Lens. */
export const SOCIAL_PAYMENT_POST_RULE_V2_FIRST_BLOCK = 6_222_966n;

/** `eth_getBlockByNumber(6222966)` — posts at/after this instant are V2-era. */
export const SOCIAL_PAYMENT_POST_RULE_V2_FIRST_BLOCK_TIMESTAMP_MS = 1_788_096_058_000;

const parseFeedTimestampMs = (timestamp: unknown): number => {
  if (typeof timestamp !== "string" || timestamp.length === 0) {
    return Number.NaN;
  }

  const value = new Date(timestamp).valueOf();
  return Number.isFinite(value) ? value : Number.NaN;
};

const isAtOrAfterSocialPaymentPostRuleV2Deploy = (
  timestamp: unknown
): boolean => {
  const timestampMs = parseFeedTimestampMs(timestamp);
  if (!Number.isFinite(timestampMs)) {
    return false;
  }

  return timestampMs >= SOCIAL_PAYMENT_POST_RULE_V2_FIRST_BLOCK_TIMESTAMP_MS;
};

const collectPostRuleAddresses = (
  post: Pick<PostFragment, "rules">
): string[] => {
  const rules = [...(post.rules?.required ?? []), ...(post.rules?.anyOf ?? [])];

  return rules.flatMap((rule) =>
    typeof rule.address === "string" ? [rule.address] : []
  );
};

const resolveOriginalFeedPost = (
  post: AnyPostFragment
): PostFragment | null => {
  if (isRepost(post)) {
    return post.repostOf ?? null;
  }

  if (post.__typename === "Post") {
    return post;
  }

  return null;
};

const hasV2SocialPaymentPostRule = (post: PostFragment): boolean =>
  collectPostRuleAddresses(post).some(isSocialPaymentPostRuleV2Address);

export const shouldHideV2EraV1OriginalFromFeeds = (
  post: AnyPostFragment
): boolean => {
  const original = resolveOriginalFeedPost(post);
  if (!original) {
    return false;
  }

  if (isCommentPost(original)) {
    return false;
  }

  if (postHasPollAction(original)) {
    return false;
  }

  if (hasV2SocialPaymentPostRule(original)) {
    return false;
  }

  return isAtOrAfterSocialPaymentPostRuleV2Deploy(original.timestamp);
};
