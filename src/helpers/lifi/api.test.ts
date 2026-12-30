import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchLifiChains,
  fetchLifiQuote,
  fetchLifiToken,
  fetchLifiTokens
} from "@/helpers/lifi/api";

vi.mock("@/helpers/supabase/getSupabaseConfig", () => ({
  getLifiFunctionUrl: () => "https://proxy.test/lifi",
  getSupabaseConfig: () => ({ anonKey: "anon" })
}));

const TOKEN = {
  address: "0x940181a94A35A4569E4529A3CDfB74e38FD98631",
  chainId: 8453,
  decimals: 18,
  name: "Aerodrome",
  symbol: "AERO"
};

const PROXY = "https://proxy.test/lifi";

const reply = (payload: unknown) => {
  const fetchMock = vi.fn(
    async (_url: string, _init: RequestInit) =>
      new Response(JSON.stringify(payload))
  );

  vi.stubGlobal("fetch", fetchMock);

  return () => JSON.parse(String(fetchMock.mock.calls[0][1].body));
};

/** LI.FI's own lists and our proxy, each with what it says; null is no answer. */
const replyBoth = (open: unknown, proxied: unknown) => {
  const asked: { body: unknown; isProxy: boolean; url: string }[] = [];

  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const isProxy = url === PROXY;
    const payload = isProxy ? proxied : open;

    asked.push({
      body: init?.body ? JSON.parse(String(init.body)) : null,
      isProxy,
      url
    });

    if (payload === null) {
      throw new TypeError("Failed to fetch");
    }

    return new Response(JSON.stringify(payload));
  });

  return asked;
};

afterEach(() => vi.unstubAllGlobals());

describe("the lists", () => {
  const CHAIN = { id: 8453, key: "bas", mainnet: true, name: "Base" };

  it("come from LI.FI itself, one question for each network", async () => {
    const asked = replyBoth({ tokens: { 8453: [TOKEN] } }, null);
    const lists = await fetchLifiTokens([8453, 1], 20);

    expect(lists[8453].map(({ symbol }) => symbol)).toEqual(["AERO"]);
    expect(lists[1]).toEqual([]);
    expect(
      asked.map(({ url }) => new URL(url).searchParams.get("chains"))
    ).toEqual(["8453", "1"]);
  });

  it("come from the proxy where the browser cannot reach LI.FI", async () => {
    const asked = replyBoth(null, {
      chains: [CHAIN, { ...CHAIN, id: 2741 }],
      tokens: { 8453: [TOKEN] }
    });

    expect((await fetchLifiChains()).map(({ id }) => id)).toEqual([8453]);
    expect((await fetchLifiTokens([8453], 20))[8453]).toHaveLength(1);
    expect(
      asked.filter(({ isProxy }) => isProxy).map(({ body }) => body)
    ).toEqual([
      { action: "chains" },
      { action: "tokens", chains: [8453], limit: 20 }
    ]);
  });

  it("fail when neither has them", async () => {
    replyBoth(null, null);

    await expect(fetchLifiChains()).rejects.toThrow();
  });
});

describe("fetchLifiToken", () => {
  it("asks the proxy for an address when LI.FI cannot be reached", async () => {
    const asked = replyBoth(null, { token: { ...TOKEN, trust: "flagged" } });
    const token = await fetchLifiToken(8453, TOKEN.address);

    expect(asked[1].body).toEqual({
      action: "token",
      address: TOKEN.address,
      chain: 8453
    });
    expect(token).toMatchObject({ symbol: "AERO", trust: "flagged" });
  });

  it("does not take a word it does not know for a verdict", async () => {
    replyBoth({ ...TOKEN, verificationStatus: "great" }, null);

    expect(await fetchLifiToken(8453, TOKEN.address)).not.toHaveProperty(
      "trust"
    );
  });

  it("finds nothing at an address that is no token", async () => {
    replyBoth({ message: "Not found" }, null);

    expect(await fetchLifiToken(8453, TOKEN.address)).toBeNull();
  });
});

describe("fetchLifiQuote", () => {
  const QUOTE = {
    fromToken: TOKEN,
    toToken: TOKEN,
    transactionRequest: { chainId: 8453, data: "0xab", to: TOKEN.address }
  };
  const REQUEST = {
    denyBridges: ["across"],
    fromAddress: "0x1",
    fromAmount: "100",
    fromAmountForGas: "2",
    fromChain: 8453,
    fromToken: TOKEN.address,
    toChain: 42161,
    toToken: TOKEN.address
  };

  it("hands on whom not to ask and what is to become gas", async () => {
    const asked = reply({ quote: { ...QUOTE, gasTopUpUsd: 1.97 } });
    const quote = await fetchLifiQuote(REQUEST);

    expect(asked()).toMatchObject({
      action: "quote",
      denyBridges: ["across"],
      fromAmountForGas: "2"
    });
    expect(quote?.gasTopUpUsd).toBe(1.97);
  });

  it("knows a route that brings no gas along", async () => {
    reply({ quote: { ...QUOTE, gasTopUpUsd: 0 } });
    expect((await fetchLifiQuote(REQUEST))?.gasTopUpUsd).toBeNull();

    reply({ quote: QUOTE });
    expect((await fetchLifiQuote(REQUEST))?.gasTopUpUsd).toBeNull();
  });
});
