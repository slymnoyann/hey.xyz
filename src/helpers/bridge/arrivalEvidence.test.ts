import { beforeEach, describe, expect, it, vi } from "vitest";
import { hasArrived, readHoldingsBefore } from "./arrivalEvidence";
import type { BridgeLeg, BridgeRecord } from "./transferRecord";

const { readTokenBalance } = vi.hoisted(() => ({ readTokenBalance: vi.fn() }));

vi.mock("@/helpers/bridge/readTokenBalance", () => ({ readTokenBalance }));

const leg = (more: Partial<BridgeLeg> = {}): BridgeLeg => ({
  amount: "1000",
  chainId: 42161,
  chainLogo: null,
  chainName: "Arbitrum",
  decimals: 6,
  explorer: null,
  symbol: "USDC",
  tokenAddress: "0xAf88",
  tokenLogo: null,
  usd: null,
  ...more
});
const HOUR = 60 * 60_000;
const record = (more: Partial<BridgeRecord> = {}) =>
  ({
    id: "a",
    minimum: null,
    recipient: "0xAbC",
    sentAt: 10 * HOUR,
    state: "PENDING",
    to: leg({ before: "500" }),
    ...more
  }) as BridgeRecord;

/** What each network says the recipient holds now. */
const holds = (byChain: Record<number, bigint>) =>
  readTokenBalance.mockImplementation(
    async ({ chainId }: { chainId: number }) => {
      if (byChain[chainId] === undefined) {
        throw new Error("down");
      }

      return byChain[chainId];
    }
  );

describe("readHoldingsBefore", () => {
  beforeEach(() => {
    readTokenBalance.mockReset();
  });

  it("notes what is there on every network it goes to", async () => {
    holds({ 10: 7n, 42161: 500n });

    expect(
      await readHoldingsBefore({
        others: [leg({ chainId: 10 }), leg({ chainId: 232 })],
        recipient: "0xAbC",
        to: leg()
      })
    ).toMatchObject({
      // The last one did not answer, so nothing is made up for it.
      others: [{ before: "7", chainId: 10 }, { chainId: 232 }],
      to: { before: "500" }
    });
  });

  it("adds no other networks where there are none", async () => {
    holds({ 42161: 0n });

    expect(await readHoldingsBefore({ recipient: "0xAbC", to: leg() })).toEqual(
      { to: leg({ before: "0" }) }
    );
  });
});

describe("hasArrived", () => {
  beforeEach(() => {
    readTokenBalance.mockReset();
  });

  it("goes by the least that was promised", async () => {
    holds({ 42161: 500n + 931n });

    expect(await hasArrived(record({ minimum: "950" }), [])).toBe(true);
    expect(await hasArrived(record(), [])).toBe(false);
  });

  it("waits for every network", async () => {
    const split = record({ others: [leg({ before: "0", chainId: 10 })] });

    holds({ 10: 0n, 42161: 1500n });
    expect(await hasArrived(split, [])).toBe(false);

    holds({ 10: 1000n, 42161: 1500n });
    expect(await hasArrived(split, [])).toBe(true);
  });

  it("proves nothing without knowing what was there before", async () => {
    holds({ 42161: 10_000n });

    expect(await hasArrived(record({ to: leg() }), [])).toBe(false);
    expect(
      await hasArrived(record({ to: leg({ before: "nonsense" }) }), [])
    ).toBe(false);
    expect(readTokenBalance).not.toHaveBeenCalled();
  });

  it("proves nothing while the network does not answer", async () => {
    holds({});

    expect(await hasArrived(record(), [])).toBe(false);
  });

  it("steps back where it could be another transfer's money", async () => {
    holds({ 42161: 1500n });
    const mine = record();
    const near = record({ id: "b", sentAt: mine.sentAt - HOUR / 2 });

    expect(await hasArrived(mine, [mine, near])).toBe(false);
    expect(
      await hasArrived(mine, [
        mine,
        record({ id: "c", sentAt: mine.sentAt - 2 * HOUR }),
        record({ id: "d", recipient: "0xother" }),
        record({ id: "e", to: leg({ tokenAddress: "0xdai" }) })
      ])
    ).toBe(true);
  });
});
