import { SocialPaymentActionType } from "@/helpers/socialPaymentAction";
import { getSocialPaymentPostRuleV2FeeWei } from "@/helpers/socialPaymentActionTypes";
import {
  getSocialPaymentPostRuleFeeWei,
  getSocialPaymentRuleContext
} from "@/helpers/socialPaymentPostRule";
import type { PostFragment, QuoteEmbedPostFragment } from "@/indexer/generated";
export const resolvePublishFee = (
  post?: PostFragment | null,
  quotedPost?: PostFragment | QuoteEmbedPostFragment | null,
  address?: string
) => {
  const isComment = Boolean(post);
  const isQuote = Boolean(quotedPost);
  const publishFeeAction = isComment
    ? SocialPaymentActionType.COMMENT
    : isQuote
      ? SocialPaymentActionType.QT
      : SocialPaymentActionType.POST;
  const interactionFeeContext =
    (post || quotedPost) && address
      ? getSocialPaymentRuleContext(
          (post ?? quotedPost) as PostFragment,
          publishFeeAction,
          address
        )
      : null;
  const publishFeeWei =
    !isComment && !isQuote
      ? getSocialPaymentPostRuleV2FeeWei()
      : interactionFeeContext
        ? getSocialPaymentPostRuleFeeWei(interactionFeeContext)
        : undefined;
  return { publishFeeAction, publishFeeWei };
};
