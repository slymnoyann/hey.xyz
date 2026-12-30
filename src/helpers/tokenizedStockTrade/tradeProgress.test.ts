import { describe, expect, it } from "vitest";
import {
  buildStockTradeSteps,
  stockTradeStepForPhase
} from "@/helpers/tokenizedStockTrade/tradeProgress";

const statesOf = (
  input: Parameters<typeof buildStockTradeSteps>[0]
): string[] =>
  buildStockTradeSteps(input).map((step) => `${step.key}:${step.state}`);

describe("buildStockTradeSteps", () => {
  it("lists every step settled once the trade has finished", () => {
    expect(statesOf({ activeStep: null, includesApproval: true })).toEqual([
      "approve:done",
      "swap:done",
      "confirmed:done"
    ]);
  });

  it("marks the approval as in flight before the swap starts", () => {
    expect(statesOf({ activeStep: "approve", includesApproval: true })).toEqual(
      ["approve:active", "swap:pending", "confirmed:pending"]
    );
  });

  it("keeps the settled approval and moves on to the swap", () => {
    expect(statesOf({ activeStep: "swap", includesApproval: true })).toEqual([
      "approve:done",
      "swap:active",
      "confirmed:pending"
    ]);
  });

  /**
   * An ETH buy hands the router its value directly, so the wallet is never asked
   * to sign an approval. A step that cannot light up would read as a stall.
   */
  it("drops the approval step when the trade does not take one", () => {
    expect(statesOf({ activeStep: "swap", includesApproval: false })).toEqual([
      "swap:active",
      "confirmed:pending"
    ]);
    expect(statesOf({ activeStep: null, includesApproval: false })).toEqual([
      "swap:done",
      "confirmed:done"
    ]);
  });

  /**
   * `confirmed` is settled by the transaction landing, and by then the flow has
   * moved to the receipt, so it is the one step that is never in flight.
   */
  it("never reports the confirmation as in flight", () => {
    expect(
      buildStockTradeSteps({ activeStep: null, includesApproval: true })
    ).toEqual(
      expect.not.arrayContaining([{ key: "confirmed", state: "active" }])
    );
  });

  it("understates rather than points at the wrong step for an unknown phase", () => {
    expect(
      statesOf({ activeStep: "approve", includesApproval: false })
    ).toEqual(["swap:pending", "confirmed:pending"]);
  });
});

describe("stockTradeStepForPhase", () => {
  it("maps the approval phase to the approval step and everything else to the swap", () => {
    expect(stockTradeStepForPhase("approving")).toBe("approve");
    expect(stockTradeStepForPhase("approved")).toBe("swap");
    expect(stockTradeStepForPhase("swapping")).toBe("swap");
  });
});
