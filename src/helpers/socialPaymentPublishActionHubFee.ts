import type { SocialPaymentActionType } from "@/helpers/socialPaymentActionTypes";
import type { PostQuery } from "@/indexer/generated";

type IndexedPublication = NonNullable<PostQuery["post"]>;

interface SkipPublishActionHubFeeOptions {
  postRulePrepaid?: boolean;
}

/** Skip Action Hub when the post-rule payment already settled the fee. */
export const shouldSkipPublishActionHubFeeForTargetPost = (
  _targetPost: unknown,
  options: SkipPublishActionHubFeeOptions = {}
): boolean => options.postRulePrepaid === true;

export const shouldSkipPublishActionHubFeeForIndexedPublication = (
  _indexedPost: IndexedPublication,
  _action: SocialPaymentActionType,
  options: SkipPublishActionHubFeeOptions = {}
): boolean => options.postRulePrepaid === true;
