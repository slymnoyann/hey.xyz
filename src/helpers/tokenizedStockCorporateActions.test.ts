import { describe, expect, it } from "vitest";
import {
  buildStockCorporateActionsRequestUrl,
  buildStockCorporateActionTxUrl,
  latestAppliedStockCorporateAction,
  parseStockCorporateActions,
  type StockCorporateAction,
  stockCorporateActionDate,
  stockCorporateActionShareGrowth,
  stockCorporateActionSharesGained
} from "@/helpers/tokenizedStockCorporateActions";

const TX = "0x194cf3f65e657060df3425c76cf9b03c5cc19ca0c2afe647e4f882c18c50de40";

const action = (
  overrides: Partial<StockCorporateAction> = {}
): StockCorporateAction => ({
  announcedAt: "2026-11-12T01:36:05Z",
  appliedAt: "2026-11-16T15:58:03Z",
  description: "Cash Dividend",
  dividendPerShare: 0.27,
  effectiveDate: null,
  exDate: "2026-11-12",
  id: "399166b9-8068-42a5-8924-8ce881d49376",
  multiplierAfter: 1.0005,
  multiplierBefore: 1,
  paymentDate: "2026-11-16",
  splitDenominator: null,
  splitNumerator: null,
  status: "applied",
  txHash: TX,
  type: "dividend",
  ...overrides
});

describe("parseStockCorporateActions", () => {
  it("keeps well-formed rows and drops malformed ones", () => {
    const parsed = parseStockCorporateActions({
      actions: [
        { ...action(), txHash: "not-a-hash", type: "weird" },
        { description: "no id" },
        null
      ]
    });

    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.type).toBe("other");
    expect(parsed[0]?.txHash).toBeNull();
    expect(parsed[0]?.dividendPerShare).toBe(0.27);
  });

  it("answers an empty list for a payload without actions", () => {
    expect(parseStockCorporateActions(null)).toEqual([]);
    expect(parseStockCorporateActions({ error: "x" })).toEqual([]);
  });
});

describe("share math", () => {
  it("reports the multiplier growth once applied", () => {
    expect(stockCorporateActionShareGrowth(action())).toBeCloseTo(0.0005, 10);
    expect(
      stockCorporateActionShareGrowth(action({ multiplierAfter: null }))
    ).toBeNull();
  });

  it("derives the shares a holder gained from today's count", () => {
    // 8-for-1: 80 shares today means 70 came from the split.
    const split = action({
      multiplierAfter: 8,
      multiplierBefore: 1,
      type: "split"
    });
    expect(stockCorporateActionSharesGained(split, 80)).toBeCloseTo(70, 10);
    expect(
      stockCorporateActionSharesGained(action({ status: "announced" }), 10)
    ).toBeNull();
    expect(stockCorporateActionSharesGained(split, 0)).toBeNull();
  });

  it("picks the newest applied action", () => {
    const upcoming = action({ id: "a", status: "announced" });
    const applied = action({ id: "b" });
    expect(latestAppliedStockCorporateAction([upcoming, applied])?.id).toBe(
      "b"
    );
    expect(latestAppliedStockCorporateAction([upcoming])).toBeNull();
  });
});

describe("display helpers", () => {
  it("leads an upcoming dividend with its ex-date", () => {
    expect(stockCorporateActionDate(action({ status: "announced" }))).toBe(
      "2026-11-12"
    );
    expect(stockCorporateActionDate(action())).toBe("2026-11-16T15:58:03Z");
  });

  it("builds request and explorer URLs", () => {
    expect(buildStockCorporateActionsRequestUrl("$AAPLc")).toBe(
      "/stocks?actions=AAPLc"
    );
    expect(buildStockCorporateActionTxUrl(action())).toBe(
      `https://basescan.org/tx/${TX}`
    );
    expect(buildStockCorporateActionTxUrl(action({ txHash: null }))).toBeNull();
  });
});
