import type { Address, WalletClient } from "viem";
import type { Config } from "wagmi";
import { CHAIN } from "@/data/chain";
import { ERRORS } from "@/data/errors";
import { assertSignlessSessionHealthy } from "@/helpers/signless/ensureSignlessSessionHealth";
import { recordSignlessSignerUsage } from "@/helpers/signless/recordManagerUsage";
import {
  canUsePrefilledCustomSignature,
  createSignlessWalletClient,
  tryCreateSignlessWalletClientForRaw
} from "@/helpers/signless/signlessTransactionSender";
import { getWalletClientWithRetry } from "@/helpers/walletConnectionResilience";
import type {
  Eip712TransactionRequest,
  Eip1559TransactionRequest
} from "@/indexer/generated";
import type { ApolloClientError } from "@/types/errors";

type LensTransactionRaw = Eip1559TransactionRequest | Eip712TransactionRequest;

interface ResolveTransactionWalletClientOptions {
  accountAddress?: Address | null;
  forceOwnerWallet?: boolean;
  isSignlessEnabled?: boolean;
  onError: (error: ApolloClientError) => void;
  raw?: LensTransactionRaw;
  wagmiConfig: Config;
}

export const shouldUsePrefilledSignlessTransaction = (
  isSignlessEnabled: boolean,
  raw: LensTransactionRaw
): raw is Eip712TransactionRequest =>
  isSignlessEnabled &&
  "customData" in raw &&
  canUsePrefilledCustomSignature(raw as Eip712TransactionRequest);

export const resolveTransactionWalletClient = async ({
  accountAddress,
  forceOwnerWallet = false,
  isSignlessEnabled = false,
  onError,
  raw,
  wagmiConfig
}: ResolveTransactionWalletClientOptions): Promise<WalletClient | null> => {
  if (!forceOwnerWallet && isSignlessEnabled && accountAddress) {
    if (raw && "customData" in raw) {
      const signlessWalletClient = await tryCreateSignlessWalletClientForRaw(
        accountAddress,
        raw.from as Address
      );

      if (signlessWalletClient) {
        recordSignlessSignerUsage(raw.from as Address);
        return signlessWalletClient;
      }
    }

    try {
      const signlessSession =
        await assertSignlessSessionHealthy(accountAddress);
      recordSignlessSignerUsage(signlessSession.signerAddress);
      return await createSignlessWalletClient(signlessSession.privateKey);
    } catch {
      // Fall back to owner wallet when signless is unavailable.
    }
  }

  const walletClient = await getWalletClientWithRetry(wagmiConfig, {
    chainId: CHAIN.id
  });

  if (!walletClient?.account) {
    onError({
      message: ERRORS.SignWallet,
      name: "WalletClient"
    });
    return null;
  }

  return walletClient;
};

export default resolveTransactionWalletClient;
