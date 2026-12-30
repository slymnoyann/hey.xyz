import { type Address, createPublicClient, erc20Abi } from "viem";
import {
  ACROSS_CHAIN_BY_ID,
  getAcrossChainTransport
} from "@/data/acrossChains";
import type { LifiToken } from "@/helpers/lifi/types";

/** Nothing a contract calls itself may take over the page. */
const NAME_LIMIT = 40;
const SYMBOL_LIMIT = 16;

const plain = (text: string, limit: number): string =>
  text
    .replace(/[\p{C}\p{Zl}\p{Zp}]/gu, "")
    .trim()
    .slice(0, limit);

/** A token as its own contract describes it. Null for any other address. */
export const readTokenContract = async (
  chainId: number,
  address: string
): Promise<LifiToken | null> => {
  const chain = ACROSS_CHAIN_BY_ID.get(chainId);

  if (!chain) {
    return null;
  }

  const client = createPublicClient({
    chain,
    transport: getAcrossChainTransport(chainId)
  });
  const contract = { abi: erc20Abi, address: address as Address };
  const [decimals, symbol, name] = await Promise.all([
    client.readContract({ ...contract, functionName: "decimals" }),
    client.readContract({ ...contract, functionName: "symbol" }),
    client.readContract({ ...contract, functionName: "name" }).catch(() => "")
  ]);
  const shownSymbol = plain(symbol, SYMBOL_LIMIT);

  return shownSymbol && decimals <= 36
    ? {
        address,
        chainId,
        coinKey: null,
        decimals,
        logoURI: null,
        name: plain(name, NAME_LIMIT) || shownSymbol,
        priceUSD: null,
        symbol: shownSymbol
      }
    : null;
};
