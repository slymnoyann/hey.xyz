import { shortNetworkName } from "@/helpers/bridge/assets";
import {
  type BridgeTokenHolding,
  toTokenHolding
} from "@/helpers/bridge/tokenHolding";
import type { NetworkHoldings } from "@/helpers/bridge/walletHoldings";
import type { LifiChain, LifiToken } from "@/helpers/lifi/types";

/** A token on one network, as the picker lists it. */
export interface AssetRow {
  chain: LifiChain;
  /** Null where the wallet has none of it, or has not been read. */
  holding: BridgeTokenHolding | null;
  /** How far down its network's list it stands, the most traded one first. */
  place: number;
  token: LifiToken;
}

/** Found by its name, and on no list: after all that are. */
export const UNLISTED_PLACE = 1_000;
/** So many of the coins of a well-known network are what most people look for. */
const HEAD_LENGTH = 3;
/** Among the most traded of its network, a token has been looked at enough. */
const WELL_TRADED_PLACES = 60;

const keyOf = (chainId: number, address: string): string =>
  `${chainId}:${address.toLowerCase()}`;

const isFlagged = ({ token }: AssetRow): boolean => token.trust === "flagged";

const worthOf = ({ holding }: AssetRow): number => holding?.valueUsd ?? -1;

const amountOrder = (left: AssetRow, right: AssetRow): number =>
  worthOf(right) - worthOf(left) ||
  Number(right.holding !== null) - Number(left.holding !== null);

/**
 * Everything there is to choose from on these networks: what their lists name,
 * what a search found, and what the wallet holds beyond them.
 */
export const assetRows = ({
  chains,
  found = {},
  holdings,
  isFoundByAddress = false,
  tokensOf
}: {
  chains: readonly LifiChain[];
  /** Tokens that came up in a search, the most traded first. */
  found?: Record<number, readonly LifiToken[]>;
  holdings: ReadonlyMap<number, NetworkHoldings>;
  /** One was asked for by its address, so that is the one that is meant. */
  isFoundByAddress?: boolean;
  tokensOf: (chainId: number) => readonly LifiToken[];
}): AssetRow[] =>
  chains.flatMap((chain) => {
    const known = holdings.get(chain.id);
    const rows = new Map<string, AssetRow>();
    const names = new Set(
      tokensOf(chain.id).map(({ symbol }) => symbol.toLowerCase())
    );
    const add = (tokens: readonly LifiToken[], firstPlace: number) => {
      for (const [index, token] of tokens.entries()) {
        const address = token.address.toLowerCase();

        if (!rows.has(address)) {
          const amount = known?.balances.get(address) ?? 0n;

          rows.set(address, {
            chain,
            holding: amount > 0n ? toTokenHolding(token, amount) : null,
            place: firstPlace + index,
            token
          });
        }
      }
    };

    add(tokensOf(chain.id), 0);
    add(
      // Of several that go by one name only the most traded comes up: the rest
      // are copies, a dozen of them for every coin worth copying.
      (found[chain.id] ?? []).filter(({ address, symbol }) => {
        const name = symbol.toLowerCase();
        const isCopy = names.has(name);

        names.add(name);

        return (
          !isCopy ||
          isFoundByAddress ||
          (known?.balances.get(address.toLowerCase()) ?? 0n) > 0n
        );
      }),
      UNLISTED_PLACE
    );
    // Last, for what a list says of a token is newer than what was kept of it.
    add(known?.tokens ?? [], UNLISTED_PLACE);

    return [...rows.values()];
  });

/**
 * Whether to warn of a token. "Unverified" only says that nobody has checked it,
 * which on two dozen networks goes for all of them, USDC included: it counts for
 * what is hardly traded, and for what was looked up by its name or address.
 */
export const isDoubtful = ({
  place,
  token: { trust }
}: Pick<AssetRow, "place" | "token">): boolean =>
  trust === "flagged" ||
  (trust === "unverified" && place >= WELL_TRADED_PLACES);

export const heldRows = (rows: readonly AssetRow[]): AssetRow[] =>
  rows.filter(({ holding }) => holding !== null).sort(amountOrder);

/**
 * What is there to choose besides, best known first: the first coins of the
 * networks people use most, then the most traded of every other. What LI.FI
 * warns of does not come up unless it is asked for.
 */
export const browseRows = (
  rows: readonly AssetRow[],
  networkRank: (chainId: number) => number,
  featuredCount: number
): AssetRow[] => {
  const isHead = ({ chain, place }: AssetRow): boolean =>
    place < HEAD_LENGTH && networkRank(chain.id) < featuredCount;

  return rows
    .filter((row) => row.holding === null && !isFlagged(row))
    .sort(
      (left, right) =>
        Number(isHead(right)) - Number(isHead(left)) ||
        (isHead(left)
          ? networkRank(left.chain.id) - networkRank(right.chain.id) ||
            left.place - right.place
          : left.place - right.place ||
            networkRank(left.chain.id) - networkRank(right.chain.id))
    );
};

export const searchWords = (typed: string): string[] =>
  typed.toLowerCase().split(/\s+/).filter(Boolean);

const isNetwork = ({ chain }: AssetRow, word: string): boolean =>
  chain.name.toLowerCase().includes(word);

/** How close a token is to a word: 0 is the word itself, 4 not at all. */
const distance = ({ token }: AssetRow, word: string): number => {
  const symbol = token.symbol.toLowerCase();
  const name = token.name.toLowerCase();
  const address = token.address.toLowerCase();

  if (symbol === word || address === word) {
    return 0;
  }

  return symbol.startsWith(word)
    ? 1
    : name.startsWith(word)
      ? 2
      : symbol.includes(word) ||
          name.includes(word) ||
          (word.length > 5 && address.includes(word))
        ? 3
        : 4;
};

const isUnverified = ({ token }: AssetRow): boolean =>
  token.trust === "unverified";

/**
 * What goes by all of these words, "usdc arbitrum" being a token and where it
 * is. The closest comes first; of equals, what the wallet has most of. What
 * LI.FI warns of only comes up by its address.
 */
export const searchRows = (
  rows: readonly AssetRow[],
  typed: string,
  networkRank: (chainId: number) => number
): AssetRow[] => {
  const words = searchWords(typed);
  const hits = rows.flatMap((row) => {
    const distances = words.map((word) => distance(row, word));

    const isMeant =
      !isFlagged(row) ||
      row.holding !== null ||
      words.includes(row.token.address.toLowerCase());

    return isMeant &&
      words.every((word, index) => distances[index] < 4 || isNetwork(row, word))
      ? [{ closeness: Math.min(...distances), row }]
      : [];
  });

  return hits
    .sort(
      (left, right) =>
        Number(isFlagged(left.row)) - Number(isFlagged(right.row)) ||
        left.closeness - right.closeness ||
        amountOrder(left.row, right.row) ||
        Number(isUnverified(left.row)) - Number(isUnverified(right.row)) ||
        // One coin on many networks goes by the network, many coins by trade.
        (left.closeness === 0
          ? networkRank(left.row.chain.id) - networkRank(right.row.chain.id) ||
            left.row.place - right.row.place
          : left.row.place - right.row.place ||
            networkRank(left.row.chain.id) - networkRank(right.row.chain.id))
    )
    .map(({ row }) => row);
};

/** The networks a search names, for asking LI.FI about those alone. */
export const networksNamed = (
  chains: readonly LifiChain[],
  typed: string
): { chainId: number | null; rest: string } => {
  const words = searchWords(typed);

  for (const [index, word] of words.entries()) {
    const chain =
      words.length > 1 && word.length > 2
        ? chains.find((item) =>
            shortNetworkName(item.name).toLowerCase().startsWith(word)
          )
        : undefined;

    if (chain) {
      return {
        chainId: chain.id,
        rest: words.filter((_, place) => place !== index).join(" ")
      };
    }
  }

  return { chainId: null, rest: words.join(" ") };
};

/** What a token goes by on its network, which several of them may do. */
export const calledKey = ({ chain, token }: AssetRow): string =>
  `${chain.id}:${token.symbol.toLowerCase()}`;

/** The names that say too little, because more than one of these has them. */
export const sharedNames = (rows: readonly AssetRow[]): Set<string> => {
  const seen = new Set<string>();

  return new Set(
    rows.map(calledKey).filter((key) => {
      const isKnown = seen.has(key);

      seen.add(key);

      return isKnown;
    })
  );
};

export const rowKey = ({ chain, token }: AssetRow): string =>
  keyOf(chain.id, token.address);
