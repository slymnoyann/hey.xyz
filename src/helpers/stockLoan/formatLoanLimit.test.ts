import { describe, expect, test } from "vitest";
import { formatLoanLimit } from "@/helpers/stockLoan/formatLoanLimit";

describe("formatLoanLimit", () => {
  test("never prints more than can be had", () => {
    expect(formatLoanLimit(0.7488, "en")).toBe("0.74");
    expect(formatLoanLimit(9.999, "en")).toBe("9.99");
    expect(formatLoanLimit(749.98, "en")).toBe("749");
  });

  test("keeps the cents while they matter, in the reader's own format", () => {
    expect(formatLoanLimit(0.7, "en")).toBe("0.70");
    expect(formatLoanLimit(0.57, "en")).toBe("0.57");
    expect(formatLoanLimit(0.74, "tr")).toBe("0,74");
    expect(formatLoanLimit(1490.08, "en")).toBe("1,490");
  });
});
