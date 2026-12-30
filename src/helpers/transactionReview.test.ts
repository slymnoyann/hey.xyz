import { describe, expect, it, vi } from "vitest";
import { reviewDecision } from "./bridge/review";
import {
  DEFAULT_SETTINGS,
  slippageDecimal,
  slippageWarning
} from "./bridge/settings";
import {
  balanceRaw,
  spendableWei,
  withdrawRaw,
  withdrawText
} from "./withdrawAmount";

describe("Transfer review", () => {
  it("does not authorize an expired quote or carry consent to its replacement", () => {
    const send = vi.fn();
    const submit = (
      expiresAt: number,
      priceImpactPercent: number,
      accepted: boolean
    ) => {
      const step = reviewDecision(
        { expiresAt, priceImpactPercent },
        accepted,
        10
      );
      if (step === "confirm") send();
      return step;
    };
    expect(submit(10, -0.5, true)).toBe("refresh");
    expect(submit(20, -4, false)).toBe("acknowledge");
    expect(submit(20, -3, false)).toBe("acknowledge");
    expect(send).not.toHaveBeenCalled();
    submit(20, -4, true);
    expect(send).toHaveBeenCalledTimes(1);
  });
  it("keeps the custom tolerance explicit", () => {
    const custom = (slippageCustom: string) => ({
      ...DEFAULT_SETTINGS,
      slippage: "custom" as const,
      slippageCustom
    });
    for (const raw of ["", "0", "100", "-1", "1e-3", "0.001", "1.2."])
      expect(slippageDecimal(custom(raw))).toBeNull();
    expect(slippageDecimal(custom("0,5"))).toBe(0.005);
    expect(slippageWarning(custom("8"))).toBe("high");
    expect(slippageWarning(custom(".01"))).toBe("low");
  });
  it("preserves all base units and never rounds the max balance up", () => {
    for (const raw of [
      "1.123456789012345678",
      "0.0000001",
      "0.000000000000000001"
    ]) {
      expect(withdrawText(withdrawRaw(raw.replace(".", ",")) ?? 0n)).toBe(raw);
    }
    expect(spendableWei(balanceRaw("1.153456789012345678"))).toBe(
      1123456789012345678n
    );
    expect(spendableWei(balanceRaw("0.029"))).toBe(0n);
    for (const raw of [
      "1.1234567890123456789",
      "1e-7",
      "0",
      "-1",
      "1..",
      "1,2.3"
    ])
      expect(withdrawRaw(raw)).toBeNull();
  });
});
