export const SocialPaymentActionType = {
  COMMENT: 1,
  POST: 0,
  QT: 3,
  REPOST: 2
} as const;

export type SocialPaymentActionType =
  (typeof SocialPaymentActionType)[keyof typeof SocialPaymentActionType];

const CENT = 10n ** 16n;

export const SOCIAL_PAYMENT_FEE_WEI: Record<
  SocialPaymentActionType,
  { author: bigint; treasury: bigint }
> = {
  [SocialPaymentActionType.POST]: { author: 0n, treasury: 3n * CENT },
  [SocialPaymentActionType.COMMENT]: {
    author: 1n * CENT,
    treasury: 1n * CENT
  },
  [SocialPaymentActionType.REPOST]: { author: 1n * CENT, treasury: 0n },
  [SocialPaymentActionType.QT]: { author: 1n * CENT, treasury: 2n * CENT }
};

export const getSocialPaymentTotalFee = (
  action: SocialPaymentActionType
): bigint => {
  const { author, treasury } = SOCIAL_PAYMENT_FEE_WEI[action];
  return author + treasury;
};

/** V2 post rule: every action type is a flat 0.09 GHO. */
export const SOCIAL_PAYMENT_POST_RULE_V2_FEE_WEI = 9n * CENT;

export const getSocialPaymentPostRuleV2FeeWei = (): bigint =>
  SOCIAL_PAYMENT_POST_RULE_V2_FEE_WEI;
