import { describe, expect, it } from "vitest";
import {
  computePendingFeeNextRetryAt,
  computePendingFeeRetryDelayMs,
  hasExhaustedPendingFeeAutoResume,
  PENDING_FEE_MAX_AUTO_RESUME_ATTEMPTS,
  shouldBackoffPendingFeeFailure
} from "@/helpers/pendingSocialPaymentFee/pendingFeeRetryBackoff";

describe("shouldBackoffPendingFeeFailure", () => {
  it("backs off transient batch failures", () => {
    expect(shouldBackoffPendingFeeFailure("batch_failed")).toBe(true);
    expect(shouldBackoffPendingFeeFailure("wallet_disconnected")).toBe(true);
  });

  it("does not back off reasons the user has to resolve", () => {
    expect(shouldBackoffPendingFeeFailure("insufficient_balance")).toBe(false);
    expect(shouldBackoffPendingFeeFailure("signless_unhealthy")).toBe(false);
    expect(shouldBackoffPendingFeeFailure("indexer_timeout")).toBe(false);
    expect(shouldBackoffPendingFeeFailure(undefined)).toBe(false);
  });
});

describe("computePendingFeeRetryDelayMs", () => {
  it("doubles the delay per attempt", () => {
    expect(computePendingFeeRetryDelayMs(1)).toBe(60_000);
    expect(computePendingFeeRetryDelayMs(2)).toBe(120_000);
    expect(computePendingFeeRetryDelayMs(3)).toBe(240_000);
  });

  it("caps the delay at half an hour", () => {
    expect(computePendingFeeRetryDelayMs(20)).toBe(30 * 60_000);
  });
});

describe("hasExhaustedPendingFeeAutoResume", () => {
  it("stops after the attempt budget", () => {
    expect(hasExhaustedPendingFeeAutoResume(undefined)).toBe(false);
    expect(
      hasExhaustedPendingFeeAutoResume(PENDING_FEE_MAX_AUTO_RESUME_ATTEMPTS - 1)
    ).toBe(false);
    expect(
      hasExhaustedPendingFeeAutoResume(PENDING_FEE_MAX_AUTO_RESUME_ATTEMPTS)
    ).toBe(true);
  });
});

describe("computePendingFeeNextRetryAt", () => {
  it("schedules the next attempt for a transient failure", () => {
    expect(computePendingFeeNextRetryAt("batch_failed", 2, 1_000)).toBe(
      1_000 + 120_000
    );
  });

  it("leaves the record immediately resumable otherwise", () => {
    expect(computePendingFeeNextRetryAt("insufficient_balance", 3, 1_000)).toBe(
      undefined
    );
  });
});
