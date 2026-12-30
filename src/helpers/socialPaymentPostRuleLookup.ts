import { CONTRACTS } from "@/data/contracts";
import type {
  FeedPostRuleFragment,
  PostFragment,
  PostRuleFragment
} from "@/indexer/generated";

const normalizeAddress = (address: string): string => address.toLowerCase();

const SOCIAL_PAYMENT_POST_RULE_V2_ADDRESS = normalizeAddress(
  CONTRACTS.socialPaymentPostRule
);

const SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS_ADDRESS = normalizeAddress(
  CONTRACTS.socialPaymentPostRuleV2Previous
);

const SOCIAL_PAYMENT_POST_RULE_V1_ADDRESS = normalizeAddress(
  CONTRACTS.socialPaymentPostRuleV1
);

const SOCIAL_PAYMENT_POST_RULE_LEGACY_ADDRESS = normalizeAddress(
  CONTRACTS.socialPaymentPostRuleLegacy
);

const SOCIAL_PAYMENT_POST_RULE_V2_ADDRESSES = new Set([
  SOCIAL_PAYMENT_POST_RULE_V2_ADDRESS,
  SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS_ADDRESS
]);

const SOCIAL_PAYMENT_POST_RULE_V1_OR_LEGACY_ADDRESSES = new Set([
  SOCIAL_PAYMENT_POST_RULE_V1_ADDRESS,
  SOCIAL_PAYMENT_POST_RULE_LEGACY_ADDRESS
]);

const KNOWN_SOCIAL_PAYMENT_POST_RULE_ADDRESSES = new Set([
  SOCIAL_PAYMENT_POST_RULE_V2_ADDRESS,
  SOCIAL_PAYMENT_POST_RULE_V2_PREVIOUS_ADDRESS,
  SOCIAL_PAYMENT_POST_RULE_V1_ADDRESS,
  SOCIAL_PAYMENT_POST_RULE_LEGACY_ADDRESS
]);

const SOCIAL_PAYMENT_ACTION_ADDRESS = normalizeAddress(
  CONTRACTS.socialPaymentAction
);

/** Feed lists omit `config` / `executesOn`; detail views still use full PostRule. */
type SocialPaymentPostRuleLike =
  | PostRuleFragment
  | (FeedPostRuleFragment &
      Partial<Pick<PostRuleFragment, "config" | "executesOn">>);

type SocialPaymentPostRulesLike = {
  required?: SocialPaymentPostRuleLike[] | null;
  anyOf?: SocialPaymentPostRuleLike[] | null;
};

/** Minimal author shape for payout resolution (root or target). */
type SocialPaymentPayoutAuthorInput = {
  address?: string | null;
};

/** Fields read when walking post → root for a social-payment rule. */
export type PostSocialPaymentRuleResolveInput = {
  rules?: SocialPaymentPostRulesLike | null;
  root?: {
    rules?: SocialPaymentPostRulesLike | null;
    feed?: PostFragment["feed"];
    id?: PostFragment["id"];
    author?: SocialPaymentPayoutAuthorInput | PostFragment["author"] | null;
  } | null;
  feed?: PostFragment["feed"];
  id?: PostFragment["id"];
  author?: SocialPaymentPayoutAuthorInput | PostFragment["author"] | null;
};

export type PostSocialPaymentRuleLookup = PostSocialPaymentRuleResolveInput & {
  feed?: PostFragment["feed"];
  id: PostFragment["id"];
  author?: PostFragment["author"];
};

export const isSocialPaymentPostRuleV2Address = (
  address: string | null | undefined
): boolean =>
  typeof address === "string" &&
  SOCIAL_PAYMENT_POST_RULE_V2_ADDRESSES.has(normalizeAddress(address));

export const isSocialPaymentPostRuleV1OrLegacyAddress = (
  address: string | null | undefined
): boolean =>
  typeof address === "string" &&
  SOCIAL_PAYMENT_POST_RULE_V1_OR_LEGACY_ADDRESSES.has(
    normalizeAddress(address)
  );

export const isSocialPaymentPostRule = (
  rule: Pick<SocialPaymentPostRuleLike, "address" | "type">
): boolean =>
  rule.type === "UNKNOWN" &&
  typeof rule.address === "string" &&
  KNOWN_SOCIAL_PAYMENT_POST_RULE_ADDRESSES.has(normalizeAddress(rule.address));

export const findSocialPaymentPostRule = (
  post: PostSocialPaymentRuleResolveInput | null | undefined
): SocialPaymentPostRuleLike | null => {
  if (!post?.rules) {
    return null;
  }

  const rules = [...(post.rules.required ?? []), ...(post.rules.anyOf ?? [])];
  return rules.find(isSocialPaymentPostRule) ?? null;
};

export const resolveSocialPaymentPostRuleRoot = (
  post: PostSocialPaymentRuleResolveInput
): PostSocialPaymentRuleResolveInput =>
  (post.root ?? post) as PostSocialPaymentRuleResolveInput;

export const resolveSocialPaymentPostRuleAnchor = (
  targetPost: PostSocialPaymentRuleResolveInput
): {
  feedPost: PostSocialPaymentRuleLookup;
  rule: SocialPaymentPostRuleLike;
} | null => {
  const targetRule = findSocialPaymentPostRule(targetPost);
  if (targetRule) {
    return {
      feedPost: targetPost as PostSocialPaymentRuleLookup,
      rule: targetRule
    };
  }

  const rootPost = resolveSocialPaymentPostRuleRoot(targetPost);
  const rootRule = findSocialPaymentPostRule(rootPost);
  if (rootRule) {
    return {
      feedPost: rootPost as PostSocialPaymentRuleLookup,
      rule: rootRule
    };
  }

  return null;
};

export const hasSocialPaymentPostRuleOnPostOrRoot = (
  post: PostSocialPaymentRuleResolveInput
): boolean => resolveSocialPaymentPostRuleAnchor(post) !== null;

export const isSocialPaymentActionModuleAddress = (
  address: string | null | undefined
): boolean =>
  typeof address === "string" &&
  normalizeAddress(address) === SOCIAL_PAYMENT_ACTION_ADDRESS;
