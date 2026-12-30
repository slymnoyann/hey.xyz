import type { Address, Chain, Hex, PublicClient } from "viem";
import { encodeFunctionData, erc20Abi } from "viem";
import { getAccount, switchChain } from "wagmi/actions";
import { wagmiConfig } from "@/components/Common/Providers/Web3Provider";
import { ACROSS_CHAIN_BY_ID } from "@/data/acrossChains";
import {
  BASE_BUILDER_CODE_CHAIN_ID,
  withBaseBuilderCode
} from "@/helpers/baseBuilderCode";
import { publicClientFor } from "@/helpers/bridge/publicClient";
import { isLifiNativeToken, type LifiQuote } from "@/helpers/lifi/types";
import { sendAndFind } from "@/helpers/sendAndFind";
import { waitForReceipt } from "@/helpers/waitForReceipt";
import { getWalletClientWithRetry } from "@/helpers/walletConnectionResilience";

export type LifiExecutePhase = "approve" | "send" | "switch";

const requireNetwork = (
  chainId: number
): { chain: Chain; client: PublicClient } => {
  const chain = ACROSS_CHAIN_BY_ID.get(chainId);
  const client = publicClientFor(chainId);

  if (!(chain && client)) {
    throw new Error("Unsupported chain");
  }

  return { chain, client };
};

/**
 * Switches to the quote's source chain, approves the LI.FI spender when the
 * token is an ERC-20, then sends the quote's transaction.
 */
export const executeLifiQuote = async (
  quote: LifiQuote,
  onPhase?: (phase: LifiExecutePhase) => void
): Promise<Hex> => {
  const { chain, client } = requireNetwork(quote.transactionRequest.chainId);
  const { chainId: activeChainId } = getAccount(wagmiConfig);

  if (activeChainId !== chain.id) {
    onPhase?.("switch");
    await switchChain(wagmiConfig, { chainId: chain.id });
  }

  const walletClient = await getWalletClientWithRetry(wagmiConfig, {
    chainId: chain.id
  });

  if (!walletClient?.account) {
    throw new Error("Wallet account required");
  }

  const fromToken = quote.fromToken.address as Address;
  const spender = quote.approvalAddress as Address | null;
  const amount = BigInt(quote.fromAmount);

  if (!isLifiNativeToken(fromToken) && spender) {
    const allowance = await client.readContract({
      abi: erc20Abi,
      address: fromToken,
      args: [walletClient.account.address, spender],
      functionName: "allowance"
    });

    if (allowance < amount) {
      onPhase?.("approve");
      const approvalHash = await sendAndFind(walletClient, client, {
        chain,
        data: withBaseBuilderCode(
          chain.id,
          encodeFunctionData({
            abi: erc20Abi,
            args: [spender, amount],
            functionName: "approve"
          })
        ) as Hex,
        to: fromToken,
        value: 0n
      });
      await waitForReceipt(client, { hash: approvalHash });
    }
  }

  onPhase?.("send");
  const gasLimit = quote.transactionRequest.gasLimit;
  const gas = gasLimit
    ? BigInt(gasLimit) + (chain.id === BASE_BUILDER_CODE_CHAIN_ID ? 1_000n : 0n)
    : undefined;

  return sendAndFind(walletClient, client, {
    chain,
    data: withBaseBuilderCode(
      chain.id,
      quote.transactionRequest.data as Hex
    ) as Hex,
    gas,
    to: quote.transactionRequest.to as Address,
    value: BigInt(quote.transactionRequest.value)
  });
};
