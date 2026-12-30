import { describe, expect, it } from "vitest";
import {
  isDeterministicOrbRejection,
  isOrbDeterministicRejectionError,
  OrbDeterministicRejectionError
} from "@/helpers/sponsorTransactionViaOrb";

describe("isDeterministicOrbRejection", () => {
  it("refuses to retry a simulated failure", () => {
    expect(
      isDeterministicOrbRejection(400, "FAILED", "Transaction will fail")
    ).toBe(true);
  });

  it("refuses to retry any 4xx that names a revert", () => {
    expect(
      isDeterministicOrbRejection(
        422,
        "FAILED",
        "execution reverted: DoesNotExist"
      )
    ).toBe(true);
  });

  it("keeps transient failures retryable", () => {
    expect(
      isDeterministicOrbRejection(500, "FAILED", "Transaction will fail")
    ).toBe(false);
    expect(
      isDeterministicOrbRejection(429, "FAILED", "sponsorship limit")
    ).toBe(false);
    expect(isDeterministicOrbRejection(408, "FAILED", "timeout")).toBe(false);
  });

  it("ignores unrelated failures", () => {
    expect(isDeterministicOrbRejection(400, "FAILED", "invalid params")).toBe(
      false
    );
    expect(isDeterministicOrbRejection(200, "SUCCESS", undefined)).toBe(false);
  });
});

describe("OrbDeterministicRejectionError", () => {
  it("carries the Orb message", () => {
    const error = new OrbDeterministicRejectionError("Transaction will fail");

    expect(isOrbDeterministicRejectionError(error)).toBe(true);
    expect(error.orbMessage).toBe("Transaction will fail");
    expect(isOrbDeterministicRejectionError(new Error("nope"))).toBe(false);
  });
});
