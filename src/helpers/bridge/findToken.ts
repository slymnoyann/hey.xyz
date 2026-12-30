import { fetchLifiToken } from "@/helpers/lifi/api";
import type { LifiToken } from "@/helpers/lifi/types";

/** The contract itself, where LI.FI has never heard of it. */
const readContract = async (
  chainId: number,
  address: string
): Promise<LifiToken | null> => {
  const { readTokenContract } = await import(
    "@/helpers/bridge/readTokenContract"
  );

  return readTokenContract(chainId, address);
};

/**
 * A token by its address, for one that is on no list: null where there is none.
 * What nobody has vouched for says so, whatever it calls itself.
 */
export const findToken = async (
  chainId: number,
  address: string
): Promise<LifiToken | null> => {
  const token =
    (await fetchLifiToken(chainId, address).catch(() => null)) ??
    (await readContract(chainId, address).catch(() => null));

  return token && { ...token, trust: token.trust ?? "unverified" };
};
