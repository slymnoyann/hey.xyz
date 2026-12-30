import { createPublicClient, type PublicClient } from "viem";
import {
  ACROSS_CHAIN_BY_ID,
  getAcrossChainTransport
} from "@/data/acrossChains";

/** Reads from one of the bridge's networks; null for any other. */
export const publicClientFor = (chainId: number): PublicClient | null => {
  const chain = ACROSS_CHAIN_BY_ID.get(chainId);

  return chain
    ? createPublicClient({ chain, transport: getAcrossChainTransport(chainId) })
    : null;
};
