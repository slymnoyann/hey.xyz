import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchOpenChains,
  fetchOpenToken,
  fetchOpenTokens,
  fetchOpenWallet
} from "@/helpers/lifi/openLists";

const AERO = {
  address: "0x940181a94A35A4569E4529A3CDfB74e38FD98631",
  chainId: 8453,
  decimals: 18,
  name: "Aerodrome",
  symbol: "AERO",
  verificationStatus: "unverified"
};
const NATIVE = {
  address: "0x0000000000000000000000000000000000000000",
  chainId: 534352,
  decimals: 18,
  name: "ETH",
  symbol: "ETH",
  verificationStatus: "flagged"
};
const network = (id: number, more = {}) => ({
  chainType: "EVM",
  id,
  key: "sco",
  logoURI: "https://logo.test/scroll.svg",
  mainnet: true,
  metamask: {
    blockExplorerUrls: ["https://scan.test/", "https://other.test/"],
    rpcUrls: ["https://rpc.test"]
  },
  name: "Scroll",
  nativeToken: NATIVE,
  ...more
});

const reply = (payload: unknown, status = 200) => {
  const fetchMock = vi.fn(
    async (_url: string, _init?: RequestInit) =>
      new Response(JSON.stringify(payload), { status })
  );

  vi.stubGlobal("fetch", fetchMock);

  return () => new URL(fetchMock.mock.calls[0][0]);
};

afterEach(() => vi.unstubAllGlobals());

describe("fetchOpenChains", () => {
  it("reads a network with the first of its nodes and explorers", async () => {
    const asked = reply({ chains: [network(534352)] });

    expect(await fetchOpenChains()).toEqual([
      {
        blockExplorerUrl: "https://scan.test/",
        id: 534352,
        key: "sco",
        logoURI: "https://logo.test/scroll.svg",
        mainnet: true,
        name: "Scroll",
        nativeToken: expect.objectContaining({ symbol: "ETH" }),
        rpcUrl: "https://rpc.test"
      }
    ]);
    expect(asked().pathname).toBe("/v1/chains");
  });

  it("does not take a warning about a network's own coin", async () => {
    reply({ chains: [network(534352)] });

    expect((await fetchOpenChains())[0].nativeToken).not.toHaveProperty(
      "trust"
    );
  });

  it("leaves out test networks and the ones the bridge does without", async () => {
    reply({
      chains: [network(1), network(81457), network(84532, { mainnet: false })]
    });

    expect((await fetchOpenChains()).map(({ id }) => id)).toEqual([1]);
  });

  it("takes no networks at all for a failure", async () => {
    reply({ chains: [] });
    await expect(fetchOpenChains()).rejects.toThrow();

    reply({ message: "Too many requests" }, 429);
    await expect(fetchOpenChains()).rejects.toThrow("429");
  });
});

describe("fetchOpenTokens", () => {
  it("asks for the most traded of some networks", async () => {
    const asked = reply({ tokens: { 8453: [AERO, { symbol: "broken" }] } });
    const tokens = await fetchOpenTokens({ chainIds: [8453, 1], limit: 60 });

    expect(Object.fromEntries(asked().searchParams)).toEqual({
      chains: "8453,1",
      limit: "60",
      orderBy: "volumeUSD24H"
    });
    expect(tokens).toEqual({
      8453: [expect.objectContaining({ symbol: "AERO", trust: "unverified" })]
    });
  });

  it("looks for a name on every network", async () => {
    const asked = reply({ tokens: {} });

    await fetchOpenTokens({ limit: 8, search: "usd coin" });

    expect(Object.fromEntries(asked().searchParams)).toEqual({
      chainTypes: "EVM",
      limit: "8",
      orderBy: "volumeUSD24H",
      search: "usd coin"
    });
  });
});

describe("fetchOpenToken", () => {
  it("has an answer for an address that is no token", async () => {
    reply({ message: "Not found" }, 404);

    expect(await fetchOpenToken(8453, AERO.address)).toBeNull();
  });

  it("does not take being turned away for that answer", async () => {
    reply({ message: "Too many requests" }, 429);
    await expect(fetchOpenToken(8453, AERO.address)).rejects.toThrow();

    reply({}, 502);
    await expect(fetchOpenToken(8453, AERO.address)).rejects.toThrow();
  });
});

describe("fetchOpenWallet", () => {
  it("names what is held, less what LI.FI warns of", async () => {
    reply({
      balances: {
        8453: [AERO, { ...AERO, symbol: "FREE", verificationStatus: "flagged" }]
      }
    });

    const tokens = await fetchOpenWallet("0xabc");

    expect(tokens[8453].map(({ symbol }) => symbol)).toEqual(["AERO"]);
  });
});
