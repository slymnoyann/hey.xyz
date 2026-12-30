import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LifiToken } from "@/helpers/lifi/types";
import {
  readCachedBridgeHoldings,
  writeCachedBridgeHoldings
} from "./balanceCache";

const memory = new Map<string, string>();

vi.stubGlobal("localStorage", {
  clear: () => memory.clear(),
  getItem: (key: string) => memory.get(key) ?? null,
  removeItem: (key: string) => memory.delete(key),
  setItem: (key: string, value: string) => memory.set(key, value)
});

const token = (address: string, symbol: string): LifiToken => ({
  address,
  chainId: 1,
  coinKey: symbol,
  decimals: 6,
  logoURI: null,
  name: symbol,
  priceUSD: "1",
  symbol
});

const ACCOUNT = "0xAbC0000000000000000000000000000000000001";
const USDC = token("0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", "USDC");
const DAI = token("0x6B175474E89094C44Da98b954EedeAC495271d0F", "DAI");

const keep = (
  tokens: LifiToken[],
  balances: [LifiToken, bigint][],
  now: number,
  account = ACCOUNT
) =>
  writeCachedBridgeHoldings(
    account,
    new Map([
      [
        1,
        {
          at: now,
          balances: new Map(
            balances.map(([{ address }, amount]) => [
              address.toLowerCase(),
              amount
            ])
          ),
          tokens
        }
      ]
    ])
  );

describe("bridge balance cache", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("keeps only owned tokens and reads them back per chain", () => {
    keep(
      [USDC, DAI],
      [
        [USDC, 5_000_000n],
        [DAI, 0n]
      ],
      1_000
    );

    const cached = readCachedBridgeHoldings(ACCOUNT.toLowerCase(), 2_000);
    const chain = cached.get(1);

    expect(chain?.tokens.map((item) => item.symbol)).toEqual(["USDC"]);
    expect(chain?.balances.get(USDC.address.toLowerCase())).toBe(5_000_000n);
  });

  it("stores an emptied chain so a spent balance does not come back", () => {
    keep([USDC], [[USDC, 1n]], 1_000);
    keep([USDC], [[USDC, 0n]], 2_000);

    expect(readCachedBridgeHoldings(ACCOUNT, 3_000).get(1)?.tokens).toEqual([]);
  });

  it("drops what is older than a week", () => {
    keep([USDC], [[USDC, 1n]], 0);

    const day = 24 * 60 * 60 * 1000;

    expect(readCachedBridgeHoldings(ACCOUNT, 6 * day).size).toBe(1);
    expect(readCachedBridgeHoldings(ACCOUNT, 8 * day).size).toBe(0);
  });

  it("has room for a few wallets, the last one used among them", () => {
    for (const digit of ["1", "2", "3", "4", "5"]) {
      keep([USDC], [[USDC, 1n]], 0, `0x${digit}`);
    }

    expect(readCachedBridgeHoldings("0x1", 1).size).toBe(0);
    expect(readCachedBridgeHoldings("0x5", 1).size).toBe(1);
  });

  it("survives a corrupt store", () => {
    localStorage.setItem("hey.bridge.balances.v1", "{not json");

    expect(readCachedBridgeHoldings(ACCOUNT).size).toBe(0);
  });
});
