import { parseEther } from "viem";

const ONCHAIN_GM_TESTNET_CHAIN_IDS = [
  5042002, 21894, 91342, 984, 1336, 4441, 267, 42101, 11155931, 46630, 1913,
  10778
] as const;

const onchainGmTestnetChainIdSet = new Set<number>(
  ONCHAIN_GM_TESTNET_CHAIN_IDS
);

export const isOnchainGmTestnet = (chainId: number): boolean =>
  onchainGmTestnetChainIdSet.has(chainId);

const STANDARD_GM_FEE = "0.000029";
const STANDARD_GM_FEE_WITH_REFERRAL = "0.00002465";
const DEFAULT_DEPLOY_FEE = "0.000035";

const legacyGmFeesByChainId: Record<
  number,
  { withReferral: string; withoutReferral: string }
> = {
  267: { withoutReferral: "0.1", withReferral: "0.08" },
  984: { withoutReferral: "0.3", withReferral: "0.2" },
  1336: { withoutReferral: "0.5", withReferral: "0.4" },
  1913: { withoutReferral: "0.005", withReferral: "0.004" },
  4441: { withoutReferral: "0.01", withReferral: "0.008" },
  10778: { withoutReferral: "1", withReferral: "0.8" },
  21894: { withoutReferral: "0.05", withReferral: "0.04" },
  42101: { withoutReferral: "0.01", withReferral: "0.008" },
  46630: {
    withoutReferral: "0.000029",
    withReferral: "0.00002465"
  },
  5042002: { withoutReferral: "0.5", withReferral: "0.4" }
};

const legacyDeployFeesByChainId: Record<number, string> = {
  267: "0.1",
  984: "0.2",
  1336: "2",
  1913: "0.006",
  4441: "0.01",
  10778: "1.5",
  21894: "0.006",
  42101: "0.01",
  46630: "0.000035",
  5042002: "1"
};

export const getLegacyGmFeeWei = (
  chainId: number,
  hasReferral: boolean
): bigint => {
  const fees = legacyGmFeesByChainId[chainId];

  if (fees) {
    return parseEther(hasReferral ? fees.withReferral : fees.withoutReferral);
  }

  return parseEther(
    hasReferral ? STANDARD_GM_FEE_WITH_REFERRAL : STANDARD_GM_FEE
  );
};

export const getLegacyDeployFeeWei = (chainId: number): bigint => {
  const fee = legacyDeployFeesByChainId[chainId];

  if (fee) {
    return parseEther(fee);
  }

  return parseEther(DEFAULT_DEPLOY_FEE);
};
