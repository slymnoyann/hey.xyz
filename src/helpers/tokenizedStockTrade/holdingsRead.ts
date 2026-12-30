import { type Address, getAddress } from "viem";
import {
  ERC20_ABI,
  EVM_ADDRESS_PATTERN,
  getBasePublicClient
} from "@/helpers/tokenizedStockTrade/chain";
import {
  STOCK_TOKEN_DEFAULT_DECIMALS,
  type StockHolding,
  type StockHoldingToken
} from "@/helpers/tokenizedStockTrade/holdings";
import { coalesceInFlight } from "@/helpers/tokenizedStockTrade/inFlightDedupe";

interface ReadStockHoldingsParams {
  owner: string;
  tokens: StockHoldingToken[];
}

interface NormalizedToken {
  address: Address;
  token: StockHoldingToken;
}

/**
 * The upstream catalog can ship an address whose EIP-55 checksum does not match
 * its casing (Base's `BIRDc` does). viem rejects such an address, and because the
 * rejection is shared across the whole request it fails every call in the batch,
 * not just that token. Lowercasing first drops the checksum comparison, so the
 * catalog casing can never blank out the wallet.
 */
export const normalizeStockTokenAddress = (
  contractAddress: string
): Address | null => {
  if (!EVM_ADDRESS_PATTERN.test(contractAddress)) {
    return null;
  }

  return getAddress(contractAddress.toLowerCase());
};

interface NormalizedTokenBalance {
  balance: bigint;
  decimals: number;
}

/**
 * One Multicall3 round-trip for `balanceOf` over every entry, then a second,
 * far smaller one for `decimals` — but only for tokens the wallet actually
 * holds. Decimals is a static ERC-20 value and a zero-balance row formats as
 * "0" regardless of scale, so reading it for all ~184 tokens was ~half the
 * on-chain work for a number nothing displayed. Splitting the reads keeps the
 * hot path to a single balance pass; a wallet with no holdings never issues the
 * decimals call at all. Failures are reported by omission so the caller can
 * retry them.
 */
const readTokenBalances = async (
  owner: Address,
  entries: NormalizedToken[]
): Promise<Map<number, NormalizedTokenBalance>> => {
  const client = getBasePublicClient();
  const addresses = entries.map((entry) => entry.address);

  const balanceResults = await client.multicall({
    allowFailure: true,
    contracts: addresses.map((address) => ({
      abi: ERC20_ABI,
      address,
      args: [owner] as const,
      functionName: "balanceOf" as const
    }))
  });

  const held = new Map<number, Address>();
  entries.forEach((entry, index) => {
    const result = balanceResults[index];

    if (result?.status === "success" && result.result > 0n) {
      held.set(index, entry.address);
    }
  });

  const decimals = new Map<string, number>();
  if (held.size > 0) {
    const heldAddresses = [...held.values()];
    const decimalsResults = await client.multicall({
      allowFailure: true,
      contracts: heldAddresses.map((address) => ({
        abi: ERC20_ABI,
        address,
        functionName: "decimals" as const
      }))
    });

    heldAddresses.forEach((address, index) => {
      const result = decimalsResults[index];

      if (result?.status === "success") {
        decimals.set(address.toLowerCase(), Number(result.result));
      }
    });
  }

  const balances = new Map<number, NormalizedTokenBalance>();

  entries.forEach((entry, index) => {
    const result = balanceResults[index];

    if (result?.status !== "success") {
      return;
    }

    const balance = result.result;

    if (balance > 0n) {
      const tokenDecimals = decimals.get(entry.address.toLowerCase());

      // A held token whose decimals read failed is omitted so the retry can
      // re-run both reads rather than print a guessed scale.
      if (tokenDecimals === undefined) {
        return;
      }

      balances.set(index, { balance, decimals: tokenDecimals });
      return;
    }

    balances.set(index, { balance, decimals: STOCK_TOKEN_DEFAULT_DECIMALS });
  });

  return balances;
};

const readStockHoldingsUncached = async ({
  owner: rawOwner,
  tokens
}: ReadStockHoldingsParams): Promise<StockHolding[]> => {
  const owner = rawOwner as Address;
  const normalizedTokens: NormalizedToken[] = [];

  for (const token of tokens) {
    const address = normalizeStockTokenAddress(token.contractAddress);

    if (address) {
      normalizedTokens.push({ address, token });
    }
  }

  if (normalizedTokens.length === 0) {
    return [];
  }

  const firstPass = await readTokenBalances(owner, normalizedTokens);

  /**
   * A single failed `balanceOf` used to drop that token from the whole list, so
   * a held position vanished from the portfolio without a word. One retry of
   * just the failures costs a second round-trip and leaves only a token the
   * chain genuinely refuses out, which is the state the totals already account
   * for as "unpriced".
   */
  const missing = normalizedTokens
    .map((entry, index) => ({ entry, index }))
    .filter(({ index }) => !firstPass.has(index));

  const retried =
    missing.length > 0 && missing.length < normalizedTokens.length
      ? await readTokenBalances(
          owner,
          missing.map(({ entry }) => entry)
        )
      : new Map<number, NormalizedTokenBalance>();

  const holdings: StockHolding[] = [];

  normalizedTokens.forEach((entry, index) => {
    const retriedIndex = missing.findIndex((item) => item.index === index);
    const balance =
      firstPass.get(index) ??
      (retriedIndex === -1 ? undefined : retried.get(retriedIndex));

    if (!balance) {
      return;
    }

    holdings.push({
      balance: balance.balance,
      decimals: balance.decimals,
      token: entry.token
    });
  });

  // Every call failed. Returning an empty list here would read as "no stocks",
  // which is exactly how a mis-checksummed catalog address stayed invisible, so
  // surface it as a failed read instead.
  if (holdings.length === 0) {
    throw new Error("No tokenized stock balances could be read on Base");
  }

  return holdings;
};

/**
 * Reads the owner's balance for every catalog token in a single Multicall3
 * (balances + decimals). Zero balances are kept: the wallet lists the whole
 * catalog so a token the owner does not hold still offers a way to buy it, and
 * per-call failures are tolerated so one dead token cannot hide the rest.
 *
 * Loaded on demand from the stock page. A static import would pull the Base
 * public client into the catalog chunk, so the list could not paint until
 * `viem` had downloaded.
 *
 * Concurrent identical reads share one in-flight promise (not a lasting cache).
 */
export const readStockHoldings = (
  params: ReadStockHoldingsParams
): Promise<StockHolding[]> => {
  const ownerKey = params.owner.toLowerCase();
  const tokenKey = params.tokens
    .map((token) => token.contractAddress.toLowerCase())
    .sort()
    .join(",");

  return coalesceInFlight(`stock-holdings:${ownerKey}:${tokenKey}`, () =>
    readStockHoldingsUncached(params)
  );
};
