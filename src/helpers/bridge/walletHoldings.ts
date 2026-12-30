import type { Address } from "viem";
import { create } from "zustand";
import {
  type CachedChainHoldings,
  readCachedBridgeHoldings,
  writeCachedBridgeHoldings
} from "@/helpers/bridge/balanceCache";
import type { ReadBridgeTokenBalancesParams } from "@/helpers/bridge/tokenBalances";
import { toTokenHolding } from "@/helpers/bridge/tokenHolding";
import type { LifiToken } from "@/helpers/lifi/types";

export interface NetworkHoldings {
  /** Of every token that was asked about, zeros included, by its address. */
  balances: ReadonlyMap<string, bigint>;
  /** When the network was last asked; null for what an earlier visit left. */
  readAt: number | null;
  /** The tokens held, as last described: not all of them are on a list. */
  tokens: readonly LifiToken[];
}

/** What to ask a network about. */
export interface NetworkQuestion {
  chainId: number;
  tokens: readonly LifiToken[];
}

interface WalletHoldings {
  account: string | null;
  networks: ReadonlyMap<number, NetworkHoldings>;
}

/** Networks asked at the same time, each at an address of its own. */
const AT_ONCE = 16;
/** A network that takes longer is not waited for. */
const ANSWER_WITHIN_MS = 8_000;
/** Answers that come close together are told together. */
const TELL_AFTER_MS = 60;

/**
 * What the reader's wallet holds, network by network, from its first read on:
 * whoever opens the list of tokens finds it as it was a moment ago, and what has
 * changed since comes to it.
 */
export const useWalletHoldingsStore = create<WalletHoldings>(() => ({
  account: null,
  networks: new Map()
}));

const keyOf = ({ address }: LifiToken): string => address.toLowerCase();

const uniqueTokens = (tokens: readonly LifiToken[]): LifiToken[] => [
  ...new Map(tokens.map((token) => [keyOf(token), token])).values()
];

/** What a network has been asked about, each with the answer it waits for. */
let asked = new Map<number, Map<string, Promise<void>>>();

let running = 0;
const waiting: (() => void)[] = [];

const inTurn = async <Result>(task: () => Promise<Result>): Promise<Result> => {
  if (running >= AT_ONCE) {
    await new Promise<void>((resolve) => waiting.push(resolve));
  }

  running += 1;

  try {
    return await task();
  } finally {
    running -= 1;
    waiting.shift()?.();
  }
};

interface News {
  askedAt: number;
  balances: ReadonlyMap<string, bigint>;
  chainId: number;
  /** All that is known of the network was asked about, not only a part. */
  isWhole: boolean;
  tokens: readonly LifiToken[];
}

/** Told a moment after the first of it came. */
let news: News[] = [];

const withNews = (
  known: NetworkHoldings | undefined,
  { askedAt, balances, isWhole, tokens }: News
): NetworkHoldings => {
  // Asked earlier and answered later: what came in between is newer.
  const isLate = askedAt < (known?.readAt ?? 0);
  const merged = isLate
    ? new Map([...balances, ...(known?.balances ?? [])])
    : new Map([...(known?.balances ?? []), ...balances]);

  return {
    balances: merged,
    readAt: isWhole && !isLate ? askedAt : (known?.readAt ?? null),
    tokens: uniqueTokens([...(known?.tokens ?? []), ...tokens]).filter(
      (token) => (merged.get(keyOf(token)) ?? 0n) > 0n
    )
  };
};

const tell = () => {
  const { account, networks } = useWalletHoldingsStore.getState();
  const next = new Map(networks);
  const heard = new Map<number, CachedChainHoldings>();

  for (const item of news) {
    const holdings = withNews(next.get(item.chainId), item);

    next.set(item.chainId, holdings);
    heard.set(item.chainId, {
      ...holdings,
      at: holdings.readAt ?? item.askedAt
    });
  }

  news = [];
  useWalletHoldingsStore.setState({ networks: next });

  if (account) {
    writeCachedBridgeHoldings(account, heard);
  }
};

const follow = (account: string) => {
  if (useWalletHoldingsStore.getState().account === account) {
    return;
  }

  asked = new Map();
  news = [];
  useWalletHoldingsStore.setState({
    account,
    networks: new Map(
      [...readCachedBridgeHoldings(account)].map(
        ([chainId, { balances, tokens }]) => [
          chainId,
          { balances, readAt: null, tokens }
        ]
      )
    )
  });
};

const giveUp = (): Promise<Map<string, bigint>> =>
  new Promise((resolve) =>
    setTimeout(() => resolve(new Map()), ANSWER_WITHIN_MS)
  );

let network: Promise<typeof import("@/helpers/bridge/tokenBalances")> | null =
  null;

/** Speaking to the networks takes a lot of code, and a visitor has no wallet. */
const readBalances = async (
  question: ReadBridgeTokenBalancesParams
): Promise<Map<string, bigint>> => {
  network ??= import("@/helpers/bridge/tokenBalances");

  try {
    return await (await network).readBridgeTokenBalances(question);
  } catch (error) {
    // It may be the code that did not come: the next question asks for it anew.
    network = null;
    throw error;
  }
};

const read = async (
  account: Address,
  chainId: number,
  tokens: readonly LifiToken[],
  isWhole: boolean
): Promise<void> => {
  const askedAt = Date.now();
  const round = asked;
  const balances = await inTurn(() =>
    Promise.race([readBalances({ account, chainId, tokens }), giveUp()])
  ).catch(() => new Map<string, bigint>());

  // Another wallet is being read by now.
  if (round !== asked) {
    return;
  }

  for (const token of tokens) {
    asked.get(chainId)?.delete(keyOf(token));
  }

  if (
    balances.size > 0 &&
    news.push({ askedAt, balances, chainId, isWhole, tokens }) === 1
  ) {
    setTimeout(tell, TELL_AFTER_MS);
  }
};

const ask = async (
  account: Address,
  { chainId, tokens }: NetworkQuestion,
  maxAgeMs: number
): Promise<void> => {
  const known = useWalletHoldingsStore.getState().networks.get(chainId);
  const isWhole = !known?.readAt || Date.now() - known.readAt > maxAgeMs;
  // One that has only just been read is asked about what it was not asked then.
  const wanted = uniqueTokens(
    isWhole ? [...(known?.tokens ?? []), ...tokens] : tokens
  ).filter((token) => isWhole || !known?.balances.has(keyOf(token)));
  const underWay = asked.get(chainId) ?? new Map<string, Promise<void>>();
  const waitingFor = new Set(
    wanted.flatMap((token) => underWay.get(keyOf(token)) ?? [])
  );
  const open = wanted.filter((token) => !underWay.has(keyOf(token)));

  if (open.length > 0) {
    const answer = read(account, chainId, open, isWhole);

    asked.set(chainId, underWay);
    waitingFor.add(answer);

    for (const token of open) {
      underWay.set(keyOf(token), answer);
    }
  }

  await Promise.all(waitingFor);
};

/**
 * Asks these networks what the wallet has there, all of them at once. One that
 * was asked less than `maxAgeMs` ago is only asked about what is new in the
 * question. Resolves when each has answered or been given up on.
 */
export const readWalletHoldings = async (
  account: Address,
  questions: readonly NetworkQuestion[],
  maxAgeMs = 0
): Promise<void> => {
  follow(account.toLowerCase());
  await Promise.all(
    questions.map((question) => ask(account, question, maxAgeMs))
  );
};

/** What is held, as last priced: the most valuable first. */
export const heldAssets = (
  networks: ReadonlyMap<number, NetworkHoldings>
): { chainId: number; token: LifiToken; usd: number }[] =>
  [...networks]
    .flatMap(([chainId, { balances, tokens }]) =>
      tokens.map((token) => ({
        chainId,
        token,
        usd: toTokenHolding(token, balances.get(keyOf(token))).valueUsd ?? 0
      }))
    )
    .sort((left, right) => right.usd - left.usd);

/** More than this many lists of their own would take longer than they help. */
const CLOSER_LOOKS = 5;
/** A dollar on a network says that someone uses it. */
const IN_USE_USD = 1;

/**
 * The networks this wallet is used on, most valuable first. What else it holds
 * there may stand further down their lists than anyone looks elsewhere.
 */
export const networksInUse = (
  networks: ReadonlyMap<number, NetworkHoldings>
): number[] =>
  [
    ...new Set(
      heldAssets(networks)
        .filter(({ usd }) => usd >= IN_USE_USD)
        .map(({ chainId }) => chainId)
    )
  ].slice(0, CLOSER_LOOKS);
