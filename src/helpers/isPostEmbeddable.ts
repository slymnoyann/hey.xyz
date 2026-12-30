import { isSocialPaymentPostRule } from "@/helpers/socialPaymentPostRuleLookup";
import { PostRuleType } from "@/indexer/generated";

interface PostEmbeddableRule {
  address?: string | null;
  type: PostRuleType | string;
}

interface PostEmbeddableInput {
  isDeleted?: boolean | null;
  rules?: {
    anyOf?: PostEmbeddableRule[] | null;
    required?: PostEmbeddableRule[] | null;
  } | null;
}

const isVisibilityRestrictingRule = (rule: PostEmbeddableRule): boolean => {
  if (
    rule.type === PostRuleType.FollowersOnly ||
    rule.type === "FOLLOWERS_ONLY"
  ) {
    return true;
  }

  if (rule.type === PostRuleType.Unknown || rule.type === "UNKNOWN") {
    return !isSocialPaymentPostRule({
      address: rule.address ?? "",
      type: PostRuleType.Unknown
    });
  }

  return false;
};

export const isPostEmbeddable = (
  post: PostEmbeddableInput | null | undefined
): boolean => {
  if (!post || post.isDeleted) {
    return false;
  }

  const rules = [...(post.rules?.required ?? []), ...(post.rules?.anyOf ?? [])];

  return !rules.some(isVisibilityRestrictingRule);
};

export default isPostEmbeddable;
