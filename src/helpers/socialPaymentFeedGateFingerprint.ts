import type { Address } from "viem";
import { feedPostPairKey } from "@/helpers/socialPaymentFeeOnChainReads";

export const PREMIUM_FINGERPRINT_NONE = "";

export const fingerprintEarningsKeys = (
  keys: Array<{ feedAddress: Address; postId: bigint }>
): string => {
  if (keys.length === 0) {
    return "0";
  }

  const sorted = [...keys]
    .map((key) => feedPostPairKey(key.feedAddress, key.postId))
    .sort();

  return sorted.join("\0");
};

export const fingerprintPremiumAddresses = (
  addresses: readonly Address[]
): string => {
  if (addresses.length === 0) {
    return PREMIUM_FINGERPRINT_NONE;
  }

  const sorted = [...addresses].map((address) => address.toLowerCase()).sort();

  return sorted.join("\0");
};
