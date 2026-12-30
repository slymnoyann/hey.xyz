import { beforeEach, describe, expect, it, vi } from "vitest";
import { findToken } from "./findToken";

const ADDRESS = "0x940181a94A35A4569E4529A3CDfB74e38FD98631";
const TOKEN = {
  address: ADDRESS,
  chainId: 8453,
  coinKey: null,
  decimals: 18,
  logoURI: null,
  name: "Aerodrome",
  priceUSD: null,
  symbol: "AERO"
};

const { listed, onChain } = vi.hoisted(() => ({
  listed: vi.fn(),
  onChain: vi.fn()
}));

vi.mock("@/helpers/lifi/api", () => ({ fetchLifiToken: listed }));
vi.mock("@/helpers/bridge/readTokenContract", () => ({
  readTokenContract: onChain
}));

describe("findToken", () => {
  beforeEach(() => {
    listed.mockReset().mockResolvedValue(null);
    onChain.mockReset().mockResolvedValue(null);
  });

  it("goes by the list first, with what it says about the token", async () => {
    listed.mockResolvedValue({ ...TOKEN, trust: "verified" });

    expect((await findToken(8453, ADDRESS))?.trust).toBe("verified");
    expect(onChain).not.toHaveBeenCalled();
  });

  it("asks the contract where the list does not know it or does not answer", async () => {
    onChain.mockResolvedValue(TOKEN);
    expect(await findToken(8453, ADDRESS)).toEqual({
      ...TOKEN,
      trust: "unverified"
    });

    listed.mockRejectedValue(new Error("down"));
    expect((await findToken(8453, ADDRESS))?.symbol).toBe("AERO");
  });

  it("never vouches for a token nobody has", async () => {
    listed.mockResolvedValue(TOKEN);

    expect((await findToken(8453, ADDRESS))?.trust).toBe("unverified");
  });

  it("finds nothing where there is nothing", async () => {
    onChain.mockRejectedValue(new Error("no contract"));

    expect(await findToken(8453, ADDRESS)).toBeNull();
  });
});
