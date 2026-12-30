import { type Address, createPublicClient, isAddress, zeroAddress } from "viem";
import { getAcrossChainTransport } from "@/data/acrossChains";
import { ONCHAIN_GM_ERRORS } from "@/data/errors";
import {
  ONCHAIN_DEPLOY_FACTORY_ABI,
  ONCHAIN_DEPLOY_FACTORY_V2_ABI,
  ONCHAIN_GM_ABI,
  ONCHAIN_GM_REFERRER,
  type OnchainGmNetwork
} from "@/data/onchainGm";
import {
  getLegacyDeployFeeWei,
  getLegacyGmFeeWei,
  isOnchainGmTestnet
} from "@/helpers/onchainGm/onchainGmLegacyFees";

interface FetchOnchainGmFeesArgs {
  account: Address;
  action: "deploy" | "gm";
  network: OnchainGmNetwork;
}

interface OnchainGmFeeResult {
  referrer: Address;
  value: bigint;
}

const getPublicClient = (network: OnchainGmNetwork) =>
  createPublicClient({
    chain: network.chain,
    transport: getAcrossChainTransport(network.chainId)
  });

const getReferrer = (account: Address): Address => {
  if (!isAddress(ONCHAIN_GM_REFERRER)) {
    return zeroAddress;
  }

  if (ONCHAIN_GM_REFERRER.toLowerCase() === account.toLowerCase()) {
    return zeroAddress;
  }

  return ONCHAIN_GM_REFERRER;
};

const fetchLegacyFees = (
  network: OnchainGmNetwork,
  account: Address,
  action: "deploy" | "gm"
): OnchainGmFeeResult => {
  const referrer = getReferrer(account);

  if (action === "deploy") {
    return {
      referrer: zeroAddress,
      value: getLegacyDeployFeeWei(network.chainId)
    };
  }

  return {
    referrer,
    value: getLegacyGmFeeWei(network.chainId, referrer !== zeroAddress)
  };
};

const fetchGmFee = async (
  network: OnchainGmNetwork,
  account: Address
): Promise<OnchainGmFeeResult> => {
  if (!network.gmContract) {
    throw new Error(ONCHAIN_GM_ERRORS.NOT_SUPPORTED);
  }

  if (isOnchainGmTestnet(network.chainId)) {
    return fetchLegacyFees(network, account, "gm");
  }

  const publicClient = getPublicClient(network);
  const referrer = getReferrer(account);

  if (network.gmVersion === "v3") {
    const fees = await publicClient.readContract({
      abi: ONCHAIN_GM_ABI,
      address: network.gmContract,
      functionName: "getCurrentFees"
    });

    return {
      referrer,
      value: referrer === zeroAddress ? fees[0] : fees[1]
    };
  }

  const value = await publicClient.readContract({
    abi: ONCHAIN_GM_ABI,
    address: network.gmContract,
    functionName: referrer === zeroAddress ? "GM_FEE" : "GM_FEE_WITH_REFERRAL"
  });

  return { referrer, value };
};

const fetchDeployFee = async (
  network: OnchainGmNetwork,
  account: Address
): Promise<OnchainGmFeeResult> => {
  if (isOnchainGmTestnet(network.chainId)) {
    return fetchLegacyFees(network, account, "deploy");
  }

  const publicClient = getPublicClient(network);
  const referrer = getReferrer(account);

  if (network.deployVersion === "v2") {
    const [normalWei, referralWei] = await publicClient.readContract({
      abi: ONCHAIN_DEPLOY_FACTORY_V2_ABI,
      address: network.deployContract,
      functionName: "getCurrentFees"
    });

    return {
      referrer,
      value: referrer === zeroAddress ? normalWei : referralWei
    };
  }

  const value = await publicClient.readContract({
    abi: ONCHAIN_DEPLOY_FACTORY_ABI,
    address: network.deployContract,
    functionName: "DEPLOYMENT_FEE"
  });

  return { referrer: zeroAddress, value };
};

export const fetchOnchainGmFees = async ({
  account,
  action,
  network
}: FetchOnchainGmFeesArgs) => {
  if (action === "gm") {
    return fetchGmFee(network, account);
  }

  return fetchDeployFee(network, account);
};
