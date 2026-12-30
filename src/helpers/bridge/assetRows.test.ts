import { describe, expect, it } from "vitest";
import {
  type AssetRow,
  assetRows,
  browseRows,
  heldRows,
  isDoubtful,
  networksNamed,
  searchRows,
  sharedNames
} from "@/helpers/bridge/assetRows";
import type { NetworkHoldings } from "@/helpers/bridge/walletHoldings";
import type { LifiChain, LifiToken } from "@/helpers/lifi/types";

const chain = (id: number, name: string): LifiChain => ({
  blockExplorerUrl: null,
  id,
  key: name.toLowerCase(),
  logoURI: null,
  mainnet: true,
  name,
  nativeToken: null,
  rpcUrl: null
});
const token = (
  symbol: string,
  chainId: number,
  more: Partial<LifiToken> = {}
): LifiToken => ({
  address: `0x${symbol}${chainId}`,
  chainId,
  coinKey: symbol,
  decimals: 0,
  logoURI: null,
  name: `${symbol} coin`,
  priceUSD: "1",
  symbol,
  ...more
});
const holding = (held: [LifiToken, bigint][]): NetworkHoldings => ({
  balances: new Map(
    held.map(([{ address }, amount]) => [address.toLowerCase(), amount])
  ),
  readAt: 1,
  tokens: held.filter(([, amount]) => amount > 0n).map(([item]) => item)
});

const BASE = chain(8453, "Base");
const ARBITRUM = chain(42161, "Arbitrum");
const SONIC = chain(146, "Sonic");
const CHAINS = [SONIC, BASE, ARBITRUM];
const LISTS: Record<number, LifiToken[]> = {
  146: [token("S", 146), token("USDC", 146)],
  8453: [
    token("ETH", 8453),
    token("USDC", 8453),
    token("WETH", 8453),
    token("AERO", 8453),
    token("SCAM", 8453, { trust: "flagged" })
  ],
  42161: [token("ETH", 42161), token("USDC", 42161), token("ARB", 42161)]
};
const rank = (id: number) => [8453, 42161, 146].indexOf(id);
const rowsOf = (more: Partial<Parameters<typeof assetRows>[0]> = {}) =>
  assetRows({
    chains: CHAINS,
    holdings: new Map(),
    tokensOf: (id) => LISTS[id] ?? [],
    ...more
  });
const names = (rows: readonly AssetRow[]) =>
  rows.map((row) => `${row.token.symbol}@${row.chain.name}`);

describe("assetRows", () => {
  it("adds what the wallet holds to what the lists name", () => {
    const odd = token("ODD", 8453);
    const rows = rowsOf({
      holdings: new Map([
        [
          8453,
          holding([
            [odd, 4n],
            [LISTS[8453][1], 7n],
            [LISTS[8453][0], 0n]
          ])
        ]
      ])
    });

    expect(rows).toHaveLength(11);
    expect(names(heldRows(rows))).toEqual(["USDC@Base", "ODD@Base"]);
  });

  it("goes by the price of the list, not by the one it was kept with", () => {
    const kept = { ...LISTS[8453][1], priceUSD: "9" };
    const [row] = heldRows(
      rowsOf({ holdings: new Map([[8453, holding([[kept, 7n]])]]) })
    );

    expect(row.holding?.valueUsd).toBe(7);
  });

  it("shows of a search what is new and no copy of anything", () => {
    const found = {
      8453: [
        token("usdc", 8453, { address: "0xfake" }),
        token("GHO", 8453),
        token("GHO", 8453, { address: "0xcopy" })
      ]
    };

    expect(names(rowsOf({ found }))).not.toContain("usdc@Base");
    expect(
      names(rowsOf({ found })).filter((name) => name === "GHO@Base")
    ).toHaveLength(1);
  });

  it("shows a copy to whoever holds it or asks for its address", () => {
    const copy = token("USDC", 8453, { address: "0xcopy" });
    const found = { 8453: [copy] };

    expect(rowsOf({ found, isFoundByAddress: true })).toHaveLength(11);
    expect(
      rowsOf({ found, holdings: new Map([[8453, holding([[copy, 1n]])]]) })
    ).toHaveLength(11);
    expect(rowsOf({ found })).toHaveLength(10);
  });
});

describe("heldRows", () => {
  it("puts what is worth most first and what has no price last", () => {
    const rare = token("RARE", 146, { priceUSD: null });
    const rows = rowsOf({
      holdings: new Map([
        [146, holding([[rare, 900n]])],
        [8453, holding([[LISTS[8453][1], 5n]])],
        [42161, holding([[LISTS[42161][2], 50n]])]
      ])
    });

    expect(names(heldRows(rows))).toEqual([
      "ARB@Arbitrum",
      "USDC@Base",
      "RARE@Sonic"
    ]);
  });
});

describe("browseRows", () => {
  it("starts with the first coins of the best known networks", () => {
    expect(names(browseRows(rowsOf(), rank, 2))).toEqual([
      "ETH@Base",
      "USDC@Base",
      "WETH@Base",
      "ETH@Arbitrum",
      "USDC@Arbitrum",
      "ARB@Arbitrum",
      "S@Sonic",
      "USDC@Sonic",
      "AERO@Base"
    ]);
  });

  it("leaves out what is held, which stands above", () => {
    const rows = rowsOf({
      holdings: new Map([[8453, holding([[LISTS[8453][0], 1n]])]])
    });

    expect(names(browseRows(rows, rank, 2))[0]).toBe("USDC@Base");
  });
});

describe("searchRows", () => {
  const search = (typed: string, more = {}) =>
    names(searchRows(rowsOf(more), typed, rank));

  it("goes by the network where a coin is on many", () => {
    expect(search("usdc")).toEqual([
      "USDC@Base",
      "USDC@Arbitrum",
      "USDC@Sonic"
    ]);
  });

  it("puts the one that is held first", () => {
    expect(
      search("usdc", {
        holdings: new Map([[146, holding([[LISTS[146][1], 3n]])]])
      })[0]
    ).toBe("USDC@Sonic");
  });

  it("puts the word itself before what begins with it", () => {
    expect(search("eth")).toEqual(["ETH@Base", "ETH@Arbitrum", "WETH@Base"]);
  });

  it("takes a token and its network together", () => {
    expect(search("usdc arb")).toEqual(["USDC@Arbitrum"]);
    expect(search("Arbitrum ETH")).toEqual(["ETH@Arbitrum"]);
  });

  it("shows all of a network that is named alone", () => {
    expect(search("sonic")).toEqual(["S@Sonic", "USDC@Sonic"]);
  });

  it("brings up what LI.FI warns of by its address alone", () => {
    expect(search("scam")).toEqual([]);
    expect(search("0xscam8453")).toEqual(["SCAM@Base"]);
  });

  it("puts what nobody has checked after the same that is", () => {
    const found = {
      8453: [token("GHO", 8453, { trust: "unverified" })],
      42161: [token("GHO", 42161, { trust: "verified" })]
    };

    expect(search("gho", { found })).toEqual(["GHO@Arbitrum", "GHO@Base"]);
  });
});

describe("isDoubtful", () => {
  const verdict = (trust: LifiToken["trust"], place: number) =>
    isDoubtful({ place, token: token("X", 1, { trust }) });

  it("warns of what LI.FI warns of, wherever it stands", () => {
    expect(verdict("flagged", 0)).toBe(true);
  });

  it("warns of the unchecked only where hardly anyone trades it", () => {
    expect(verdict("unverified", 1)).toBe(false);
    expect(verdict("unverified", 80)).toBe(true);
    expect(verdict("verified", 80)).toBe(false);
    expect(verdict(undefined, 1_000)).toBe(false);
  });
});

describe("networksNamed", () => {
  const CHAINS_BY_NAME = [chain(10, "OP Mainnet"), ARBITRUM, BASE];

  it("finds the network among the words", () => {
    expect(networksNamed(CHAINS_BY_NAME, "pepe arb")).toEqual({
      chainId: 42161,
      rest: "pepe"
    });
  });

  it("takes a word alone for the token it is about", () => {
    expect(networksNamed(CHAINS_BY_NAME, "arb")).toEqual({
      chainId: null,
      rest: "arb"
    });
  });
});

describe("sharedNames", () => {
  it("names what more than one of them goes by, on one network", () => {
    const rows = rowsOf({
      found: { 8453: [token("AERO", 8453, { address: "0xother" })] },
      isFoundByAddress: true
    });

    expect([...sharedNames(rows)]).toEqual(["8453:aero"]);
  });
});
