import {
  type Address,
  erc20Abi,
  HttpRequestError,
  type PublicClient,
  TimeoutError
} from "viem";
import { askHoldings, MOST_TOKENS_AT_ONCE } from "@/helpers/bridge/askHoldings";
import { publicClientFor } from "@/helpers/bridge/publicClient";
import { isLifiNativeToken, type LifiToken } from "@/helpers/lifi/types";

/** Multicall3 handles more, but a chunk this size keeps a single failed call cheap. */
const BALANCE_CHUNK_SIZE = 120;

/**
 * Multicall3 sits at one address on nearly every EVM chain, but several chain
 * definitions (Arc, newer L2s) do not declare it, and viem then refuses the
 * read outright: the chain's whole token list showed no balance at all.
 */
const CANONICAL_MULTICALL3 = "0xcA11bde05977b3631167028862bE2a173976CA11";

export interface ReadBridgeTokenBalancesParams {
  account: Address;
  chainId: number;
  tokens: readonly LifiToken[];
}

/**
 * Networks whose nodes take no code that is on no network: Viction, Hyperliquid,
 * Pharos and Lighter as of December 2026, and any other that turns out to be one.
 */
const multicallOnly = new Set<number>([88, 1337, 1672, 3586256]);

/** Nobody is there, so another way of asking would not help either. */
const isUnreachable = (error: unknown): boolean =>
  error instanceof TimeoutError ||
  (error instanceof HttpRequestError && error.status === undefined);

const chunksOf = <Item>(items: readonly Item[], length: number): Item[][] =>
  Array.from({ length: Math.ceil(items.length / length) }, (_, index) =>
    items.slice(index * length, (index + 1) * length)
  );

/** Everything in one question; null where the network's node does not take it. */
const readAtOnce = async (
  client: PublicClient,
  account: Address,
  coin: LifiToken | undefined,
  erc20: LifiToken[]
): Promise<Map<string, bigint> | null> => {
  const chunks = chunksOf(erc20, MOST_TOKENS_AT_ONCE);
  const answers = await Promise.all(
    chunks.map((chunk) =>
      askHoldings(
        client,
        account,
        chunk.map(({ address }) => address as Address)
      )
    )
  );
  const balances = new Map<string, bigint>();

  for (const [index, answer] of answers.entries()) {
    if (!answer) {
      return null;
    }

    if (coin) {
      balances.set(coin.address.toLowerCase(), answer.coin);
    }

    for (const [place, amount] of answer.tokens.entries()) {
      balances.set(chunks[index][place].address.toLowerCase(), amount);
    }
  }

  return balances;
};

const readByMulticall = async (
  client: PublicClient,
  account: Address,
  coin: LifiToken | undefined,
  erc20: LifiToken[]
): Promise<Map<string, bigint>> => {
  const balances = new Map<string, bigint>();
  const multicallAddress = client.chain?.contracts?.multicall3
    ? undefined
    : (CANONICAL_MULTICALL3 as Address);
  const chunks = chunksOf(erc20, BALANCE_CHUNK_SIZE);
  const [coinBalance, ...answers] = await Promise.all([
    coin ? client.getBalance({ address: account }).catch(() => null) : null,
    ...chunks.map((chunk) =>
      client
        .multicall({
          allowFailure: true,
          contracts: chunk.map((token) => ({
            abi: erc20Abi,
            address: token.address as Address,
            args: [account] as const,
            functionName: "balanceOf" as const
          })),
          multicallAddress
        })
        .catch(() => null)
    )
  ]);

  if (coin && coinBalance !== null) {
    balances.set(coin.address.toLowerCase(), coinBalance);
  }

  for (const [index, answer] of answers.entries()) {
    for (const [place, result] of (answer ?? []).entries()) {
      if (result.status === "success") {
        balances.set(chunks[index][place].address.toLowerCase(), result.result);
      }
    }
  }

  return balances;
};

/**
 * What a wallet has of each of these tokens, by address: one small question to
 * the network, whatever their number. Nothing at all means the network did not
 * answer; an empty wallet has a zero for each.
 */
export const readBridgeTokenBalances = async ({
  account,
  chainId,
  tokens
}: ReadBridgeTokenBalancesParams): Promise<Map<string, bigint>> => {
  const client = publicClientFor(chainId);

  if (!client || tokens.length === 0) {
    return new Map();
  }

  const unique = [
    ...new Map(
      tokens.map((token) => [token.address.toLowerCase(), token])
    ).values()
  ];
  const coin = unique.find(({ address }) => isLifiNativeToken(address));
  const erc20 = unique.filter((token) => token !== coin);

  if (erc20.length > 0 && !multicallOnly.has(chainId)) {
    try {
      const balances = await readAtOnce(client, account, coin, erc20);

      if (balances) {
        return balances;
      }
    } catch (error) {
      if (isUnreachable(error)) {
        return new Map();
      }
    }

    multicallOnly.add(chainId);
  }

  return readByMulticall(client, account, coin, erc20);
};
