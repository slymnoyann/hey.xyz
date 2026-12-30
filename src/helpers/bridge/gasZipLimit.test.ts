import { describe, expect, it, vi } from "vitest";
import { findGasZipLimit } from "@/helpers/bridge/gasZipLimit";

const fetchGasZipQuote = vi.fn();

vi.mock("@/helpers/gaszip/api", () => ({
  fetchGasZipQuote: (request: { depositWei: string }) =>
    fetchGasZipQuote(request)
}));

const pair = {
  address: "0x1",
  fromChainId: 8453,
  priceUsd: 1600,
  toChainId: 232
};
const carriesUpTo = (usd: number) =>
  fetchGasZipQuote.mockImplementation(async ({ depositWei }) => {
    if ((Number(depositWei) / 1e18) * pair.priceUsd > usd) {
      throw new Error("Quote: Please Try Again");
    }

    return {};
  });

describe("findGasZipLimit", () => {
  it("finds the largest round sum that gets a price", async () => {
    carriesUpTo(85);
    // $80 at $1,600.
    expect(await findGasZipLimit(pair)).toBe(50_000_000_000_000_000n);

    carriesUpTo(1000);
    expect(await findGasZipLimit(pair)).toBe(62_500_000_000_000_000n);
  });

  it("knows no limit where nothing is carried", async () => {
    carriesUpTo(0);
    expect(await findGasZipLimit(pair)).toBeNull();
  });
});
