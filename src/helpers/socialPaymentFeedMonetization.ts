import {
  hasSocialPaymentPostRuleOnPostOrRoot,
  isSocialPaymentActionModuleAddress,
  type PostSocialPaymentRuleResolveInput,
  resolveSocialPaymentPostRuleRoot
} from "@/helpers/socialPaymentPostRuleLookup";

interface PostWithOptionalSocialPaymentActions {
  actions?: Array<{
    __typename?: string;
    address?: null | string;
  }> | null;
}

export type { PostWithOptionalSocialPaymentActions };

const hasSocialPaymentActionModuleOnPost = (
  post: PostWithOptionalSocialPaymentActions | null | undefined
): boolean => {
  if (!post?.actions?.length) {
    return false;
  }

  return post.actions.some(
    (action) =>
      action.__typename === "UnknownPostAction" &&
      isSocialPaymentActionModuleAddress(action.address)
  );
};

const hasSocialPaymentActionModuleOnPostOrRoot = (
  post: PostSocialPaymentRuleResolveInput & PostWithOptionalSocialPaymentActions
): boolean => {
  if (hasSocialPaymentActionModuleOnPost(post)) {
    return true;
  }

  const rootPost = resolveSocialPaymentPostRuleRoot(post);
  if (
    rootPost !== post &&
    hasSocialPaymentActionModuleOnPost(
      rootPost as PostSocialPaymentRuleResolveInput &
        PostWithOptionalSocialPaymentActions
    )
  ) {
    return true;
  }

  return false;
};

export const hasSocialPaymentMonetizationOnPostOrRoot = (
  post: PostSocialPaymentRuleResolveInput & PostWithOptionalSocialPaymentActions
): boolean => {
  if (hasSocialPaymentPostRuleOnPostOrRoot(post)) {
    return true;
  }

  return hasSocialPaymentActionModuleOnPostOrRoot(post);
};
