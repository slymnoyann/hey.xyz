import { HttpRequestError, type PublicClient, TimeoutError } from "viem";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LifiToken } from "@/helpers/lifi/types";

const client = {
  chain: {},
  getBalance: vi.fn(),
  multicall: vi.fn(),
  request: vi.fn()
};

vi.mock("@/helpers/bridge/publicClient", () => ({
  publicClientFor: (chainId: number): PublicClient | null =>
    chainId === 404 ? null : (client as unknown as PublicClient)
}));

const { readBridgeTokenBalances } = await import(
  "@/helpers/bridge/tokenBalances"
);

const ACCOUNT = "0x1111111111111111111111111111111111111111";
const TOKEN: LifiToken = {
  address: "0x0000000000000000000000000000000000000000",
  chainId: 8453,
  coinKey: "ETH",
  decimals: 18,
  logoURI: null,
  name: "ETH",
  priceUSD: "2000",
  symbol: "ETH"
};
const erc20 = (digit: string): LifiToken => ({
  ...TOKEN,
  address: `0x${digit.repeat(40)}`,
  symbol: digit
});
const words = (...amounts: bigint[]) =>
  `0x${amounts.map((amount) => amount.toString(16).padStart(64, "0")).join("")}`;

/** A network nobody has asked anything of yet. */
let chainId = 9_000;
const read = (tokens: LifiToken[], on = chainId) =>
  readBridgeTokenBalances({ account: ACCOUNT, chainId: on, tokens });

beforeEach(() => {
  chainId += 1;
  vi.resetAllMocks();
});

describe("readBridgeTokenBalances", () => {
  it("asks for everything in one question of twenty bytes a token", async () => {
    client.request.mockResolvedValue(words(5n, 7n, 0n));

    const balances = await read([TOKEN, erc20("a"), erc20("b")]);

    expect(Object.fromEntries(balances)).toEqual({
      [TOKEN.address]: 5n,
      [erc20("a").address]: 7n,
      [erc20("b").address]: 0n
    });
    expect(client.request).toHaveBeenCalledTimes(1);

    const { method, params } = client.request.mock.calls[0][0];

    expect(method).toBe("eth_call");
    expect(params[0]).not.toHaveProperty("to");
    expect(
      params[0].data.endsWith(
        `${"1".repeat(40)}${"a".repeat(40)}${"b".repeat(40)}`
      )
    ).toBe(true);
    expect(client.multicall).not.toHaveBeenCalled();
  });

  it("asks about a token named twice only once", async () => {
    client.request.mockResolvedValue(words(0n, 7n));

    const balances = await read([
      erc20("a"),
      { ...erc20("a"), address: `0x${"A".repeat(40)}` }
    ]);

    expect(balances.size).toBe(1);
  });

  it("splits a very long list", async () => {
    const tokens = Array.from({ length: 301 }, (_, index) => ({
      ...TOKEN,
      address: `0x${(index + 1).toString(16).padStart(40, "0")}`
    }));

    client.request.mockImplementation(async ({ params }) => {
      // The code and the wallet come before the tokens.
      const count = (params[0].data.length - 2 - (83 + 20) * 2) / 40;

      return words(...Array.from({ length: count + 1 }, () => 1n));
    });

    expect((await read(tokens)).size).toBe(301);
    expect(client.request).toHaveBeenCalledTimes(2);
  });

  it("falls back on a multicall where a node takes no such question", async () => {
    client.request.mockResolvedValue("0x");
    client.getBalance.mockResolvedValue(5n);
    client.multicall.mockResolvedValue([
      { result: 7n, status: "success" },
      { error: new Error("reverted"), status: "failure" }
    ]);

    const tokens = [TOKEN, erc20("a"), erc20("b")];
    const balances = await read(tokens);

    expect(Object.fromEntries(balances)).toEqual({
      [TOKEN.address]: 5n,
      [erc20("a").address]: 7n
    });

    // It is not asked that way a second time.
    await read(tokens);
    expect(client.request).toHaveBeenCalledTimes(1);
    expect(client.multicall).toHaveBeenCalledTimes(2);
  });

  it("does so for a node that refuses, too", async () => {
    client.request.mockRejectedValue(
      new HttpRequestError({ status: 400, url: "https://rpc.test" })
    );
    client.multicall.mockResolvedValue([{ result: 7n, status: "success" }]);

    expect((await read([erc20("a")])).get(erc20("a").address)).toBe(7n);
  });

  it("has nothing to say of a network that does not answer", async () => {
    for (const error of [
      new TimeoutError({ body: {}, url: "https://rpc.test" }),
      new HttpRequestError({ url: "https://rpc.test" })
    ]) {
      client.request.mockRejectedValueOnce(error);
      expect((await read([TOKEN, erc20("a")])).size).toBe(0);
    }

    expect(client.multicall).not.toHaveBeenCalled();
    expect((await read([TOKEN], 404)).size).toBe(0);
  });

  it("reads a coin alone the way every node knows", async () => {
    client.getBalance.mockResolvedValue(5n);

    expect((await read([TOKEN])).get(TOKEN.address)).toBe(5n);
    expect(client.request).not.toHaveBeenCalled();
  });
});
