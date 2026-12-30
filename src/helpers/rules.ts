import type { Address } from "viem";
import type {
  AccountFollowRuleFragment,
  AccountFollowRules,
  GroupRuleFragment,
  GroupRules
} from "@/indexer/generated";
import getAnyKeyValue from "./getAnyKeyValue";

interface AssetDetails {
  assetAddress: Address | null;
  assetSymbol: string | null;
  amount: number | null;
}

const EMPTY_ASSET_DETAILS: AssetDetails = {
  amount: null,
  assetAddress: null,
  assetSymbol: null
};

const extractPaymentDetails = (
  rules: GroupRuleFragment[] | AccountFollowRuleFragment[]
): AssetDetails => {
  for (const rule of rules) {
    if (rule.type === "SIMPLE_PAYMENT") {
      return {
        amount:
          Number(getAnyKeyValue(rule.config, "amount")?.bigDecimal) || null,
        assetAddress:
          getAnyKeyValue(rule.config, "assetContract")?.address || null,
        assetSymbol: getAnyKeyValue(rule.config, "assetSymbol")?.string || null
      };
    }
  }

  return EMPTY_ASSET_DETAILS;
};

/** Same shape as Palus — reads SIMPLE_PAYMENT amount / asset from follow or group rules. */
export const getSimplePaymentDetails = (
  rules: GroupRules | AccountFollowRules | null | undefined
): AssetDetails => {
  if (!rules) {
    return EMPTY_ASSET_DETAILS;
  }

  const required = extractPaymentDetails(rules.required ?? []);
  if (required.amount || required.assetAddress) {
    return required;
  }

  return extractPaymentDetails(rules.anyOf ?? []);
};

export const requiresSimplePayment = (
  rules: GroupRules | AccountFollowRules | null | undefined
): boolean => {
  const { amount, assetAddress } = getSimplePaymentDetails(rules);
  return Boolean(assetAddress || (amount && amount > 0));
};
