import type { Address, Hex } from "viem";
import { getAccount, switchChain } from "wagmi/actions";
import { wagmiConfig } from "@/components/Common/Providers/Web3Provider";
import { ACROSS_CHAIN_BY_ID } from "@/data/acrossChains";
import { withBaseBuilderCode } from "@/helpers/baseBuilderCode";
import { publicClientFor } from "@/helpers/bridge/publicClient";
import type { RelayBridgeRaw } from "@/helpers/relay/types";
import { sendAndFind } from "@/helpers/sendAndFind";
import { waitForReceipt } from "@/helpers/waitForReceipt";
import { getWalletClientWithRetry } from "@/helpers/walletConnectionResilience";

export type RelayExecutePhase = "approve" | "send" | "switch";

/**
 * Walks the Relay recipe in order. Each step is a transaction the wallet
 * signs on the chain the step names, so a bridge can approve and then deposit
 * without a second quote. A step waits for the one before it; the last one is
 * handed back as soon as the wallet has sent it, and is watched from there.
 */
export const executeRelayQuote = async (
  quote: RelayBridgeRaw,
  onPhase?: (phase: RelayExecutePhase) => void
): Promise<Hex> => {
  const lastStep = quote.steps.at(-1);

  for (const step of quote.steps) {
    const chain = ACROSS_CHAIN_BY_ID.get(step.chainId);
    const client = publicClientFor(step.chainId);

    if (!(chain && client)) {
      throw new Error("Unsupported chain");
    }

    const { chainId: activeChainId } = getAccount(wagmiConfig);

    if (activeChainId !== chain.id) {
      onPhase?.("switch");
      await switchChain(wagmiConfig, { chainId: chain.id });
    }

    onPhase?.(step.id === "approve" ? "approve" : "send");

    const walletClient = await getWalletClientWithRetry(wagmiConfig, {
      chainId: chain.id
    });

    if (!walletClient?.account) {
      throw new Error("Wallet account required");
    }

    // Within one network the code hides the transaction from Relay, which looks
    // for its own number at the very end. Nothing waits for Relay there: the
    // network itself says when such a swap is done (`isSettledOnSend`).
    const hash = await sendAndFind(walletClient, client, {
      chain,
      data: withBaseBuilderCode(chain.id, step.data as Hex) as Hex,
      to: step.to as Address,
      value: BigInt(step.value)
    });

    if (step === lastStep) {
      return hash;
    }

    await waitForReceipt(client, { hash });
  }

  throw new Error("Relay quote has no steps");
};
