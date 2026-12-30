import type { WalletClient } from "viem";
import type { Config } from "wagmi";
import { CHAIN } from "@/data/chain";
import {
  getWalletClientWithRetry,
  primeWalletConnection
} from "@/helpers/walletConnectionResilience";

/** Owner EOA for self-funded gas when Orb sponsorship / signless manager cannot pay. */
export const resolveOwnerWalletClientForSelfFunded = async (
  config: Config
): Promise<WalletClient | null> => {
  await primeWalletConnection(config);
  const walletClient = await getWalletClientWithRetry(config, {
    chainId: CHAIN.id
  });

  return walletClient ?? null;
};

export default resolveOwnerWalletClientForSelfFunded;
