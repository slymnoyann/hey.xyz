import { type Address, createPublicClient, erc20Abi } from "viem";
import {
  ACROSS_CHAIN_BY_ID,
  getAcrossChainTransport
} from "@/data/acrossChains";
import { isLifiNativeToken } from "@/helpers/lifi/types";

const LIGHTER_CHAIN_ID = 3586256;

const isMissingLighterAccount = (error: unknown): boolean => {
  if (!(error instanceof Error)) {
    return false;
  }

  const details =
    "details" in error && typeof error.details === "string"
      ? error.details
      : "";

  return `${error.message}\n${details}`.includes(
    "Failed to fetch Lighter account index"
  );
};

/** One balance, read without the wallet code: it only takes an address. */
export const readTokenBalance = async ({
  account,
  chainId,
  tokenAddress
}: {
  account: Address;
  chainId: number;
  tokenAddress: Address;
}): Promise<bigint> => {
  const chain = ACROSS_CHAIN_BY_ID.get(chainId);

  if (!chain) {
    throw new Error("Unsupported chain");
  }

  const client = createPublicClient({
    chain,
    transport: getAcrossChainTransport(chainId)
  });

  if (isLifiNativeToken(tokenAddress)) {
    return client.getBalance({ address: account });
  }

  try {
    return await client.readContract({
      abi: erc20Abi,
      address: tokenAddress,
      args: [account],
      functionName: "balanceOf"
    });
  } catch (error) {
    // Lighter's RPC rejects an L1 address that has no exchange account.
    // That wallet holds nothing there, so the form can show zero.
    if (chainId === LIGHTER_CHAIN_ID && isMissingLighterAccount(error)) {
      return 0n;
    }

    throw error;
  }
};
