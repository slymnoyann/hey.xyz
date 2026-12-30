import type { QueryClient } from "@tanstack/react-query";
import { CHAIN } from "@/data/chain";
import { SOCIAL_PAYMENT_FEED_GATE_QUERY_KEY_PREFIX } from "@/helpers/socialPaymentOnChainFeedGate";
import {
  SOCIAL_PAYMENT_HUB_EXECUTED_META_QUERY_KEY,
  SOCIAL_PAYMENT_HUB_EXECUTED_QUERY_KEY,
  SOCIAL_PAYMENT_SETTLEMENT_META_QUERY_KEY,
  SOCIAL_PAYMENT_SETTLEMENT_QUERY_KEY
} from "@/helpers/socialPaymentOnChainLogSync";
import {
  markPostRuleAuthorEarningsStale,
  SOCIAL_PAYMENT_POST_RULE_EARNINGS_META_QUERY_KEY,
  SOCIAL_PAYMENT_POST_RULE_EARNINGS_QUERY_KEY
} from "@/helpers/socialPaymentPostRuleLogSync";
import { preferChainEarnings } from "@/helpers/storedAuthorEarnings";

export const invalidateSocialPaymentFeeCaches = async (
  queryClient: QueryClient
) => {
  markPostRuleAuthorEarningsStale();
  preferChainEarnings();
  await queryClient.invalidateQueries({
    queryKey: SOCIAL_PAYMENT_SETTLEMENT_QUERY_KEY
  });
  await queryClient.invalidateQueries({
    queryKey: SOCIAL_PAYMENT_SETTLEMENT_META_QUERY_KEY
  });
  await queryClient.invalidateQueries({
    queryKey: SOCIAL_PAYMENT_HUB_EXECUTED_QUERY_KEY
  });
  await queryClient.invalidateQueries({
    queryKey: SOCIAL_PAYMENT_HUB_EXECUTED_META_QUERY_KEY
  });
  await queryClient.invalidateQueries({
    queryKey: SOCIAL_PAYMENT_POST_RULE_EARNINGS_QUERY_KEY
  });
  await queryClient.invalidateQueries({
    queryKey: SOCIAL_PAYMENT_POST_RULE_EARNINGS_META_QUERY_KEY
  });
  await queryClient.invalidateQueries({
    queryKey: [SOCIAL_PAYMENT_FEED_GATE_QUERY_KEY_PREFIX]
  });
  await queryClient.invalidateQueries({
    queryKey: ["premiumRepostAuthors"]
  });
  await queryClient.invalidateQueries({
    queryKey: ["socialPaymentFeeOnChain"]
  });
  await queryClient.invalidateQueries({
    queryKey: ["socialPaymentAuthorEarningsWei", CHAIN.id]
  });
  await queryClient.invalidateQueries({
    queryKey: ["premiumHasMinTierPro", CHAIN.id]
  });
};
