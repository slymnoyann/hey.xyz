import { describe, expect, it } from "vitest";
import {
  formatWalletAmount,
  parseLensTokenAmount
} from "@/helpers/walletAmountFormat";

describe("parseLensTokenAmount", () => {
  it("keeps a whole-token decimal in the active locale", () => {
    expect(parseLensTokenAmount("219.865", 18)).toBe(219.865);
    expect(formatWalletAmount("219.865", "en")).toBe("219.865");
    expect(formatWalletAmount("219.91", "en")).toBe("219.91");
    expect(formatWalletAmount("219.91", "tr")).toBe("219,91");
  });

  it("keeps a short integer in whole tokens", () => {
    expect(parseLensTokenAmount("219865", 18)).toBe(219865);
    expect(formatWalletAmount(219865, "en")).toBe("219,865");
    expect(formatWalletAmount(219865, "tr")).toBe("219.865");
  });

  it("scales an integer only when it is longer than the token decimals", () => {
    const wei = 219865n * 10n ** 15n;
    expect(parseLensTokenAmount(wei.toString(), 18)).toBeCloseTo(219.865, 6);
    expect(
      formatWalletAmount(parseLensTokenAmount(wei.toString(), 18), "en")
    ).toBe("219.865");
  });
});
