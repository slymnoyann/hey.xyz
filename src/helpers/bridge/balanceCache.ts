import type { LifiToken } from "@/helpers/lifi/types";

/**
 * What a wallet held on each network when it was last read. The answer is almost
 * always the same as last time, so it is there with the first frame of a visit,
 * and the live one takes its place a moment later. Only what is held is kept: a
 * few tokens, not a network's thousands.
 *
 * Read and written from effects and callbacks only, never during a render.
 */
const STORAGE_KEY = "hey.bridge.balances.v1";
/** Longer ago than this says nothing about today. */
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
/** A wallet with dust everywhere still takes a bounded amount of room. */
const MAX_TOKENS_PER_CHAIN = 40;
const MAX_ACCOUNTS = 4;

export interface CachedChainHoldings {
  /** When the network said so. */
  at: number;
  balances: ReadonlyMap<string, bigint>;
  tokens: readonly LifiToken[];
}

interface StoredChain {
  at: number;
  holdings: { balance: string; token: LifiToken }[];
}

type StoredAccounts = Record<string, Record<string, StoredChain>>;

const readStore = (): StoredAccounts => {
  if (typeof localStorage === "undefined") {
    return {};
  }

  try {
    const parsed = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "{}"
    ) as unknown;

    return parsed !== null && typeof parsed === "object"
      ? (parsed as StoredAccounts)
      : {};
  } catch {
    return {};
  }
};

const writeStore = (store: StoredAccounts) => {
  if (typeof localStorage === "undefined") {
    return;
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Storage full or blocked: the cache is only a head start.
  }
};

const isToken = (value: unknown): value is LifiToken => {
  if (value === null || typeof value !== "object") {
    return false;
  }

  const token = value as Partial<LifiToken>;

  return (
    typeof token.address === "string" &&
    typeof token.chainId === "number" &&
    typeof token.decimals === "number" &&
    typeof token.symbol === "string"
  );
};

/** Last known holdings per chain for `account`, fresh entries only. */
export const readCachedBridgeHoldings = (
  account: string,
  now = Date.now()
): Map<number, CachedChainHoldings> => {
  const chains = readStore()[account.toLowerCase()] ?? {};
  const result = new Map<number, CachedChainHoldings>();

  for (const [chainId, entry] of Object.entries(chains)) {
    if (
      !entry ||
      typeof entry.at !== "number" ||
      now - entry.at > MAX_AGE_MS ||
      !Array.isArray(entry.holdings)
    ) {
      continue;
    }

    const balances = new Map<string, bigint>();
    const tokens: LifiToken[] = [];

    for (const holding of entry.holdings) {
      if (!isToken(holding?.token) || typeof holding.balance !== "string") {
        continue;
      }

      try {
        balances.set(
          holding.token.address.toLowerCase(),
          BigInt(holding.balance)
        );
        tokens.push(holding.token);
      } catch {
        // A malformed amount skips this token, not the chain.
      }
    }

    result.set(Number(chainId), { at: entry.at, balances, tokens });
  }

  return result;
};

/**
 * Keeps what `account` holds on the networks that have just been read. One where
 * it has nothing left is kept as such, so that what was spent does not come back
 * with the next visit.
 */
export const writeCachedBridgeHoldings = (
  account: string,
  chains: ReadonlyMap<number, CachedChainHoldings>
) => {
  const store = readStore();
  const key = account.toLowerCase();
  const kept = { ...store[key] };

  for (const [chainId, { at, balances, tokens }] of chains) {
    kept[String(chainId)] = {
      at,
      holdings: tokens
        .flatMap((token) => {
          const balance = balances.get(token.address.toLowerCase()) ?? 0n;

          return balance > 0n ? [{ balance: balance.toString(), token }] : [];
        })
        .slice(0, MAX_TOKENS_PER_CHAIN)
    };
  }

  store[key] = kept;

  for (const other of Object.keys(store)) {
    if (Object.keys(store).length <= MAX_ACCOUNTS) {
      break;
    }

    if (other !== key) {
      delete store[other];
    }
  }

  writeStore(store);
};
