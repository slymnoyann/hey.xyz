import { describe, expect, it } from "vitest";
import {
  isRecipientValid,
  NATIVE_GAS_RESERVE,
  nativeGasReserve,
  parseAmountInput,
  resolveAmountIssue,
  spendableBalance
} from "@/helpers/bridge/validation";

describe("parseAmountInput", () => {
  it("reads a whole and fractional amount", () => {
    expect(parseAmountInput("1.5", 18)).toEqual({
      kind: "ok",
      value: 1_500_000_000_000_000_000n
    });
    expect(parseAmountInput("0.000001", 6)).toEqual({
      kind: "ok",
      value: 1n
    });
  });

  it("accepts a comma as the decimal separator", () => {
    expect(parseAmountInput("2,25", 2)).toEqual({ kind: "ok", value: 225n });
  });

  it("treats empty and zero as empty", () => {
    expect(parseAmountInput("", 18)).toEqual({ kind: "empty" });
    expect(parseAmountInput("   ", 18)).toEqual({ kind: "empty" });
    expect(parseAmountInput("0", 18)).toEqual({ kind: "empty" });
    expect(parseAmountInput("0.000", 18)).toEqual({ kind: "empty" });
  });

  it("reports how many decimals are allowed", () => {
    expect(parseAmountInput("1.1234567", 6)).toEqual({
      kind: "precision",
      maxDecimals: 6
    });
  });

  it("rejects non-numeric input", () => {
    expect(parseAmountInput("abc", 18)).toEqual({ kind: "invalid" });
    expect(parseAmountInput("1.2.3", 18)).toEqual({ kind: "invalid" });
    expect(parseAmountInput(".", 18)).toEqual({ kind: "invalid" });
  });
});

describe("spendableBalance", () => {
  it("returns the balance when gas is not reserved", () => {
    expect(spendableBalance(1_000n, 0n)).toBe(1_000n);
  });

  it("keeps the native gas reserve back", () => {
    expect(
      spendableBalance(NATIVE_GAS_RESERVE + 500n, NATIVE_GAS_RESERVE)
    ).toBe(500n);
  });

  it("never goes negative", () => {
    expect(spendableBalance(100n, NATIVE_GAS_RESERVE)).toBe(0n);
  });
});

describe("nativeGasReserve", () => {
  it("keeps enough of a cheap coin to pay for the transfer", () => {
    expect(nativeGasReserve("ETH", 1500)).toBe(NATIVE_GAS_RESERVE);
    expect(nativeGasReserve("POL", 0.2)).toBe(250_000_000_000_000_000n);
    expect(nativeGasReserve("BNB", 600)).toBe(NATIVE_GAS_RESERVE);
    expect(nativeGasReserve("NEW", null)).toBe(NATIVE_GAS_RESERVE);
  });
});

describe("resolveAmountIssue", () => {
  const base = {
    balance: 1_000_000n,
    decimals: 6,
    gasReserve: 0n,
    parsed: 500_000n
  };

  it("reports an empty field", () => {
    expect(resolveAmountIssue({ ...base, amount: "" })).toEqual({
      kind: "empty"
    });
  });

  it("passes a valid amount inside the balance", () => {
    expect(resolveAmountIssue({ ...base, amount: "0.5" })).toBeNull();
  });

  it("reports excessive decimals", () => {
    expect(
      resolveAmountIssue({ ...base, amount: "1.1234567", parsed: null })
    ).toEqual({ kind: "decimals", maxDecimals: 6 });
  });

  it("reports invalid input", () => {
    expect(
      resolveAmountIssue({ ...base, amount: "1,2,3", parsed: null })
    ).toEqual({ kind: "invalid" });
  });

  it("reports an amount above the whole balance", () => {
    expect(
      resolveAmountIssue({ ...base, amount: "2", parsed: 2_000_000n })
    ).toEqual({ balance: 1_000_000n, kind: "insufficient" });
  });

  it("reports the gas reserve when only the reserve is left", () => {
    expect(
      resolveAmountIssue({
        amount: "1",
        balance: NATIVE_GAS_RESERVE + 600_000n,
        decimals: 6,
        gasReserve: NATIVE_GAS_RESERVE,
        parsed: 1_000_000n
      })
    ).toEqual({
      available: 600_000n,
      kind: "gasReserve",
      required: 1_000_000n
    });
  });

  it("skips the balance check while it is unknown", () => {
    expect(
      resolveAmountIssue({
        ...base,
        amount: "1",
        balance: null,
        parsed: 1_000_000n
      })
    ).toBeNull();
  });
});

describe("isRecipientValid", () => {
  it("accepts a checksum-agnostic EVM address", () => {
    expect(isRecipientValid("0x1004000000000000000000000000000000000004")).toBe(
      true
    );
    expect(
      isRecipientValid("  0x1004000000000000000000000000000000000004  ")
    ).toBe(true);
  });

  it("rejects partial or non-EVM values", () => {
    expect(isRecipientValid("0x10040000")).toBe(false);
    expect(isRecipientValid("1004000000000000000000000000000000000004")).toBe(
      false
    );
    expect(isRecipientValid("")).toBe(false);
  });
});
