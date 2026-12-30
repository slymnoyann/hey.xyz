import { beforeEach, describe, expect, it, vi } from "vitest";
import { checkRecipient } from "./checkRecipient";

const WALLET = "0xAbAbAbAbAbAbAbAbAbAbAbAbAbAbAbAbAbAbAbAb" as const;
const BASE = 8453;
const LENS = 232;
const ARBITRUM = 42161;

/** What each network answers. */
const chain = vi.hoisted(() => ({
  code: {} as Record<number, string | Error | undefined>,
  transactions: {} as Record<number, number>
}));

vi.mock("@/data/acrossChains", () => ({
  ACROSS_CHAIN_BY_ID: new Map([8453, 232, 42161].map((id) => [id, { id }])),
  getAcrossChainTransport: () => null
}));

vi.mock("viem", () => ({
  createPublicClient: ({ chain: { id } }: { chain: { id: number } }) => ({
    getCode: async () => {
      const code = chain.code[id];

      if (code instanceof Error) {
        throw code;
      }

      return code;
    },
    getTransactionCount: async () => chain.transactions[id] ?? 0
  })
}));

const check = () =>
  checkRecipient({
    address: WALLET,
    chainId: ARBITRUM,
    homeChainIds: [BASE]
  });

describe("checkRecipient", () => {
  beforeEach(() => {
    chain.code = {};
    chain.transactions = {};
  });

  it("knows a contract wallet that was never set up there", async () => {
    chain.code[BASE] = "0x6080";
    expect(await check()).toBe("missing");

    chain.code[ARBITRUM] = "0x6080";
    expect(await check()).toBe("contract");
  });

  it("does not take an ordinary wallet for a contract", async () => {
    chain.transactions[ARBITRUM] = 3;
    expect(await check()).toBe("fine");

    // It lends itself code for a while, and stays the same wallet everywhere.
    chain.code[BASE] = `0xef0100${"11".repeat(20)}`;
    chain.code[LENS] = "0x";
    expect(await check()).toBe("fine");
  });

  it("knows a Hey account, which is on Lens and nowhere else", async () => {
    chain.code[LENS] = "0x6080";
    chain.transactions[ARBITRUM] = 3;
    expect(await check()).toBe("lensOnly");
  });

  it("says when an address has never been used there", async () => {
    expect(await check()).toBe("unused");
  });

  it("makes do without a network that does not answer, except the one that counts", async () => {
    chain.code[BASE] = new Error("down");
    chain.transactions[ARBITRUM] = 1;
    expect(await check()).toBe("fine");

    // Whether it is a Hey account has to be known.
    chain.code[LENS] = new Error("down");
    await expect(check()).rejects.toThrow("down");
    chain.code[LENS] = undefined;

    chain.code[ARBITRUM] = new Error("down");
    await expect(check()).rejects.toThrow("down");
  });
});
