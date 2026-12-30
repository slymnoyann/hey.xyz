import {
  isRecord,
  readLifiChain,
  readLifiToken,
  readLifiTokens
} from "@/helpers/lifi/read";
import {
  HIDDEN_LIFI_CHAIN_IDS,
  type LifiChain,
  type LifiToken
} from "@/helpers/lifi/types";

/**
 * LI.FI's lists are open to anyone, without a key, and its own CDN keeps them:
 * asked from the browser they are there in a third of the time our proxy takes,
 * and the key is left to the quotes, which do need it.
 */
const OPEN_API_URL = "https://li.quest/v1";
const LIST_TIMEOUT_MS = 6_000;
/** Reading a whole wallet takes LI.FI seven seconds, the first time. */
const WALLET_TIMEOUT_MS = 20_000;

/** The first URL of a list, wherever a wallet is told of one. */
const firstOf = (value: unknown): unknown =>
  Array.isArray(value) ? value[0] : null;

const ask = async (
  path: string,
  query: Record<string, string>,
  timeoutMs = LIST_TIMEOUT_MS
): Promise<{ answer: unknown; status: number }> => {
  const response = await fetch(
    `${OPEN_API_URL}${path}?${new URLSearchParams(query)}`,
    { signal: AbortSignal.timeout(timeoutMs) }
  );

  return {
    answer: response.ok ? await response.json() : null,
    status: response.status
  };
};

const askForRecord = async (
  ...question: Parameters<typeof ask>
): Promise<Record<string, unknown>> => {
  const { answer, status } = await ask(...question);

  if (!isRecord(answer)) {
    throw new Error(`LI.FI's lists answered ${status}`);
  }

  return answer;
};

const readTokensByChain = (value: unknown): Record<number, LifiToken[]> =>
  isRecord(value)
    ? Object.fromEntries(
        Object.entries(value).map(([chainId, tokens]) => [
          Number(chainId),
          readLifiTokens(tokens)
        ])
      )
    : {};

export const fetchOpenChains = async (): Promise<LifiChain[]> => {
  const { chains } = await askForRecord("/chains", { chainTypes: "EVM" });

  if (!Array.isArray(chains) || chains.length === 0) {
    throw new Error("LI.FI's lists name no network");
  }

  return chains.flatMap((value) => {
    const wallet = isRecord(value) ? value.metamask : null;
    const chain =
      isRecord(value) && isRecord(wallet)
        ? readLifiChain({
            ...value,
            blockExplorerUrl: firstOf(wallet.blockExplorerUrls),
            rpcUrl: firstOf(wallet.rpcUrls)
          })
        : null;

    return chain?.mainnet && !HIDDEN_LIFI_CHAIN_IDS.has(chain.id)
      ? [chain]
      : [];
  });
};

/**
 * The most traded tokens of each network, or those that go by a name. Coming in
 * the order of what is traded in a day, a list needs no more than its beginning.
 */
export const fetchOpenTokens = async ({
  chainIds,
  limit,
  search
}: {
  /** All of them when there is none. */
  chainIds?: readonly number[];
  /** Of each network. */
  limit: number;
  search?: string;
}): Promise<Record<number, LifiToken[]>> => {
  const { tokens } = await askForRecord("/tokens", {
    ...(chainIds ? { chains: chainIds.join(",") } : { chainTypes: "EVM" }),
    limit: String(limit),
    orderBy: "volumeUSD24H",
    ...(search ? { search } : {})
  });

  return readTokensByChain(tokens);
};

/** Null for an address that is no token, which is an answer too. */
export const fetchOpenToken = async (
  chainId: number,
  address: string
): Promise<LifiToken | null> => {
  const { answer, status } = await ask("/token", {
    chain: String(chainId),
    token: address
  });

  if (status === 429 || status >= 500) {
    throw new Error(`LI.FI's lists answered ${status}`);
  }

  return readLifiToken(answer);
};

/**
 * What LI.FI has seen in a wallet on the eighteen networks it looks at, beyond
 * the most traded tokens, less what it warns of: that was sent there to be found.
 * The answer is up to five minutes old, so it says what to ask the networks
 * about, not how much of it there is.
 */
export const fetchOpenWallet = async (
  account: string
): Promise<Record<number, LifiToken[]>> => {
  const { balances } = await askForRecord(
    `/wallets/${account}/balances`,
    { extended: "true" },
    WALLET_TIMEOUT_MS
  );

  return Object.fromEntries(
    Object.entries(readTokensByChain(balances)).map(([chainId, tokens]) => [
      chainId,
      tokens.filter(({ trust }) => trust !== "flagged")
    ])
  );
};
