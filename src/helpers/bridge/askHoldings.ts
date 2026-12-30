import {
  type Address,
  concatHex,
  type Hex,
  hexToBigInt,
  type PublicClient,
  size,
  sliceHex
} from "viem";

/**
 * A few lines of EVM code that are on no network. A node runs them where it
 * would set up a contract, and what they return is the answer: how much the
 * wallet has of the network's own coin, then of each token, a word for each.
 *
 * A token takes 20 bytes of the question here and 224 in a multicall, so all of
 * a network fits in one small request, and every balance is of the same block.
 *
 *   00  mem[00] = balanceOf's selector, mem[04] = the wallet
 *   13  mem[40] = the wallet's own balance
 *   1d  for each token t after the code, with mem[o] for its answer:
 *         mem[o] = t.balanceOf(wallet), or 0 where that fails or takes more
 *         than 200,000 gas
 *   4a  return mem[40...o]
 */
const HOLDINGS_CODE: Hex =
  "0x6370a0823160e01b6000526014605360103960045131604052606060675b80381115604a57601481602c396020826024600060205162030d40fa82510282526014019060200190601d565b50604090036040f3";
const WORD = 32;

/** More than this in one question and a node might not have the gas for it. */
export const MOST_TOKENS_AT_ONCE = 300;

/** Null from a node that does not take a question like this one. */
export const askHoldings = async (
  client: PublicClient,
  account: Address,
  tokens: readonly Address[]
): Promise<{ coin: bigint; tokens: bigint[] } | null> => {
  const answer = await client.request({
    method: "eth_call",
    params: [{ data: concatHex([HOLDINGS_CODE, account, ...tokens]) }, "latest"]
  });

  if (size(answer) !== WORD * (tokens.length + 1)) {
    return null;
  }

  const wordAt = (index: number) =>
    hexToBigInt(sliceHex(answer, index * WORD, (index + 1) * WORD));

  return {
    coin: wordAt(0),
    tokens: tokens.map((_, index) => wordAt(index + 1))
  };
};
