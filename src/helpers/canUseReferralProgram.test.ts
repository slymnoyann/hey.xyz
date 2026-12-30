import { afterEach, describe, expect, it, vi } from "vitest";
import { PremiumTier } from "@/data/premium";
import { canUseReferralProgram } from "@/helpers/canUseReferralProgram";

describe("canUseReferralProgram", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows active Basic, Pro, and Ultra members", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-09-15T10:00:00.000Z"));
    const expiry = BigInt(Math.floor(Date.now() / 1000) + 60);

    expect(canUseReferralProgram(PremiumTier.BASIC, expiry)).toBe(true);
    expect(canUseReferralProgram(PremiumTier.PRO, expiry)).toBe(true);
    expect(canUseReferralProgram(PremiumTier.ENTERPRISE, expiry)).toBe(true);
  });

  it("rejects expired, missing, or still-loading premium", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-09-15T10:00:00.000Z"));
    const now = Math.floor(Date.now() / 1000);
    const expired = BigInt(now - 60);
    const expiry = BigInt(now + 60);

    expect(canUseReferralProgram(PremiumTier.BASIC, expired)).toBe(false);
    expect(canUseReferralProgram(PremiumTier.NONE, expiry)).toBe(false);
    expect(canUseReferralProgram(PremiumTier.BASIC, expiry, true)).toBe(false);
  });
});
