import type { Hex } from "viem";
import { getAccount, switchChain } from "wagmi/actions";
import { wagmiConfig } from "@/components/Common/Providers/Web3Provider";
import { ACROSS_CHAIN_BY_ID } from "@/data/acrossChains";
import { publicClientFor } from "@/helpers/bridge/publicClient";
import { getGasZipForwarder } from "@/helpers/gaszip/chains";
import type { GasZipQuote } from "@/helpers/gaszip/types";
import { sendAndFind } from "@/helpers/sendAndFind";
import { getWalletClientWithRetry } from "@/helpers/walletConnectionResilience";

export type GasZipExecutePhase = "send" | "switch";

/**
 * Gas.zip deposits are plain native transfers: the quote calldata encodes the
 * outbound chains and recipient, so no approval step is required.
 */
export const executeGasZipQuote = async (
  quote: GasZipQuote,
  onPhase?: (phase: GasZipExecutePhase) => void
): Promise<Hex> => {
  const chain = ACROSS_CHAIN_BY_ID.get(quote.depositChainId);
  const client = publicClientFor(quote.depositChainId);

  if (!(chain && client)) {
    throw new Error("Unsupported chain");
  }

  const forwarder = getGasZipForwarder(quote.depositChainId);

  if (!forwarder) {
    throw new Error("Unsupported chain");
  }

  const { chainId: activeChainId } = getAccount(wagmiConfig);

  if (activeChainId !== chain.id) {
    onPhase?.("switch");
    await switchChain(wagmiConfig, { chainId: chain.id });
  }

  onPhase?.("send");

  const walletClient = await getWalletClientWithRetry(wagmiConfig, {
    chainId: chain.id
  });

  if (!walletClient?.account) {
    throw new Error("Wallet account required");
  }

  // Gas.zip's Direct Forwarder decodes raw calldata by length as packed
  // destination chain IDs / recipient bytes, so ERC-8021 trailing suffixes
  // must NOT be appended here.
  return sendAndFind(walletClient, client, {
    chain,
    data: quote.calldata,
    to: forwarder,
    value: BigInt(quote.depositWei)
  });
};
