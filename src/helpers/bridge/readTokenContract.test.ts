import { describe, expect, it, vi } from "vitest";
import { readTokenContract } from "./readTokenContract";

const ADDRESS = "0x940181a94A35A4569E4529A3CDfB74e38FD98631";

const { answers } = vi.hoisted(() => ({
  answers: {} as Record<string, unknown>
}));

vi.mock("@/data/acrossChains", () => ({
  ACROSS_CHAIN_BY_ID: new Map([[8453, { id: 8453 }]]),
  getAcrossChainTransport: () => null
}));

vi.mock("viem", () => ({
  createPublicClient: () => ({
    readContract: async ({ functionName }: { functionName: string }) => {
      if (answers[functionName] === undefined) {
        throw new Error("reverted");
      }

      return answers[functionName];
    }
  }),
  erc20Abi: []
}));

const read = (next: Record<string, unknown>, chainId = 8453) => {
  for (const key of ["decimals", "name", "symbol"]) {
    answers[key] = next[key];
  }

  return readTokenContract(chainId, ADDRESS);
};

describe("readTokenContract", () => {
  it("lets no name take over the page", async () => {
    const token = await read({
      decimals: 18,
      name: `Free\u202eMoney\n${"x".repeat(80)}`,
      symbol: ` \u200bUSDC\u0000${"!".repeat(40)}`
    });

    expect(token?.name).toBe(`FreeMoney${"x".repeat(31)}`);
    expect(token?.symbol).toBe(`USDC${"!".repeat(12)}`);
  });

  it("does without a name, but not without a symbol or decimals", async () => {
    expect(await read({ decimals: 6, symbol: "ABC" })).toMatchObject({
      decimals: 6,
      name: "ABC"
    });
    expect(await read({ decimals: 6, name: "A", symbol: "\u200b" })).toBeNull();
    expect(await read({ decimals: 200, symbol: "ABC" })).toBeNull();
    await expect(read({ symbol: "ABC" })).rejects.toThrow("reverted");
  });

  it("knows nothing of a network it cannot ask", async () => {
    expect(await read({ decimals: 6, symbol: "ABC" }, 1)).toBeNull();
  });
});
