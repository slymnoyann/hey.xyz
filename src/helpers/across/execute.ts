import type { Address, Hex } from "viem";
import { encodeFunctionData, erc20Abi, parseAbi } from "viem";
import { getAccount, switchChain } from "wagmi/actions";
import { wagmiConfig } from "@/components/Common/Providers/Web3Provider";
import { ACROSS_CHAIN_BY_ID } from "@/data/acrossChains";
import type { AcrossBridgeRaw } from "@/helpers/across/types";
import { withBaseBuilderCode } from "@/helpers/baseBuilderCode";
import { publicClientFor } from "@/helpers/bridge/publicClient";
import { sendAndFind } from "@/helpers/sendAndFind";
import { waitForReceipt } from "@/helpers/waitForReceipt";
import { getWalletClientWithRetry } from "@/helpers/walletConnectionResilience";

export type AcrossExecutePhase = "approve" | "send" | "switch";

const spokePoolAbi = parseAbi([
  "function depositV3(address depositor, address recipient, address inputToken, address outputToken, uint256 inputAmount, uint256 outputAmount, uint256 destinationChainId, address exclusiveRelayer, uint32 quoteTimestamp, uint32 fillDeadline, uint32 exclusivityDeadline, bytes message) payable"
]);

/**
 * Approves the SpokePool when the deposit is an ERC-20, then calls
 * `depositV3` with the fee quote the server returned. Native deposits send
 * the amount as value and still name the wrapped token Across expects. The
 * deposit is handed back as soon as the wallet has sent it: waiting here for it
 * to be mined left the screen asking for a confirmation already given, and
 * called a slow one failed.
 */
export const executeAcrossQuote = async (
  quote: AcrossBridgeRaw,
  onPhase?: (phase: AcrossExecutePhase) => void
): Promise<Hex> => {
  const chain = ACROSS_CHAIN_BY_ID.get(quote.originChainId);
  const client = publicClientFor(quote.originChainId);

  if (!(chain && client)) {
    throw new Error("Unsupported chain");
  }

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

  const owner = walletClient.account.address;
  const spokePool = quote.spokePoolAddress as Address;
  const inputToken = quote.inputToken as Address;
  const inputAmount = BigInt(quote.inputAmount);

  if (!quote.isNative) {
    const allowance = await client.readContract({
      abi: erc20Abi,
      address: inputToken,
      args: [owner, spokePool],
      functionName: "allowance"
    });

    if (allowance < inputAmount) {
      onPhase?.("approve");
      const approvalHash = await sendAndFind(walletClient, client, {
        chain,
        data: withBaseBuilderCode(
          chain.id,
          encodeFunctionData({
            abi: erc20Abi,
            args: [spokePool, inputAmount],
            functionName: "approve"
          })
        ) as Hex,
        to: inputToken,
        value: 0n
      });
      await waitForReceipt(client, { hash: approvalHash });
    }
  }

  onPhase?.("send");

  return sendAndFind(walletClient, client, {
    chain,
    data: withBaseBuilderCode(
      chain.id,
      encodeFunctionData({
        abi: spokePoolAbi,
        args: [
          owner,
          quote.recipient as Address,
          inputToken,
          quote.outputToken as Address,
          inputAmount,
          BigInt(quote.outputAmount),
          BigInt(quote.destinationChainId),
          quote.exclusiveRelayer as Address,
          quote.quoteTimestamp,
          quote.fillDeadline,
          quote.exclusivityDeadline,
          quote.message as Hex
        ],
        functionName: "depositV3"
      })
    ) as Hex,
    to: spokePool,
    value: quote.isNative ? inputAmount : 0n
  });
};
