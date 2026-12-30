import { describe, expect, it } from "vitest";
import {
  ERC20_TRANSFER_TOPIC0,
  evaluateHeyStockTrade,
  findStockShareTransferLogIndex,
  type StockTradeEvidence
} from "./heyStockTrade";
import { AAVE_STOCKS_HUB_ADDRESS } from "./stockCostBasis";

const OWNER = "0x1111111111111111111111111111111111111111";
const OTHER = "0x2222222222222222222222222222222222222222";
const ROUTER = "0x3333333333333333333333333333333333333333";
const STOCK = "0xb200000000000000000000000000000000000abc";
const USDC = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913";
const NOW_MS = Date.parse("2026-12-12T15:00:00.000Z");

const topic = (address: string) => `0x${address.slice(2).padStart(64, "0")}`;

const shareTransfer = (from: string, to: string, logIndex = 7) => ({
  address: STOCK,
  logIndex,
  topics: [ERC20_TRANSFER_TOPIC0, topic(from), topic(to)]
});

const evidence = (
  overrides: Partial<StockTradeEvidence> = {}
): StockTradeEvidence => ({
  blockTimestamp: Math.floor(Date.parse("2026-12-12T09:30:00.000Z") / 1000),
  from: OWNER,
  logs: [shareTransfer(ROUTER, OWNER)],
  status: "success",
  ...overrides
});

describe("findStockShareTransferLogIndex", () => {
  it("finds a buy (share into the wallet) and a sell (share out of it)", () => {
    expect(
      findStockShareTransferLogIndex([shareTransfer(ROUTER, OWNER, 3)], OWNER)
    ).toBe(3);
    expect(
      findStockShareTransferLogIndex([shareTransfer(OWNER, ROUTER, 4)], OWNER)
    ).toBe(4);
  });

  it("ignores cash transfers and shares that never touch the wallet", () => {
    expect(
      findStockShareTransferLogIndex(
        [
          { ...shareTransfer(ROUTER, OWNER), address: USDC },
          shareTransfer(ROUTER, OTHER)
        ],
        OWNER
      )
    ).toBeNull();
  });
});

describe("Aave collateral", () => {
  it("does not count shares put up or taken back as a trade", () => {
    expect(
      findStockShareTransferLogIndex(
        [
          shareTransfer(OWNER, AAVE_STOCKS_HUB_ADDRESS, 1),
          shareTransfer(AAVE_STOCKS_HUB_ADDRESS, OWNER, 2)
        ],
        OWNER
      )
    ).toBeNull();
  });
});

describe("evaluateHeyStockTrade", () => {
  it("accepts today's successful buy or sell from the owner wallet", () => {
    expect(
      evaluateHeyStockTrade({
        evidence: evidence(),
        nowMs: NOW_MS,
        ownerWallet: OWNER
      })
    ).toEqual({ logIndex: 7, ok: true });

    expect(
      evaluateHeyStockTrade({
        evidence: evidence({ logs: [shareTransfer(OWNER, ROUTER, 11)] }),
        nowMs: NOW_MS,
        ownerWallet: OWNER
      })
    ).toEqual({ logIndex: 11, ok: true });
  });

  it("rejects a trade from another wallet, a revert and yesterday's fill", () => {
    const check = (overrides: Partial<StockTradeEvidence>) =>
      evaluateHeyStockTrade({
        evidence: evidence(overrides),
        nowMs: NOW_MS,
        ownerWallet: OWNER
      });

    expect(check({ from: OTHER })).toEqual({
      ok: false,
      reason: "not_owner_wallet"
    });
    expect(check({ status: "reverted" })).toEqual({
      ok: false,
      reason: "reverted"
    });
    expect(
      check({
        blockTimestamp: Math.floor(
          Date.parse("2026-12-11T23:59:59.000Z") / 1000
        )
      })
    ).toEqual({ ok: false, reason: "not_today" });
  });

  it("rejects a transaction that moved no share", () => {
    expect(
      evaluateHeyStockTrade({
        evidence: evidence({ logs: [] }),
        nowMs: NOW_MS,
        ownerWallet: OWNER
      })
    ).toEqual({ ok: false, reason: "no_share_transfer" });
  });
});
