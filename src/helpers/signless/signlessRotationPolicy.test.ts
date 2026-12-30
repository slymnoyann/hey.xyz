import { describe, expect, it } from "vitest";
import { isAccountManagerInactiveForRotation } from "@/helpers/signless/signlessRotationPolicy";

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 9, 2, 12, 0, 0);
const tenDaysAgo = NOW - 10 * DAY_MS;
const threeDaysAgo = NOW - 3 * DAY_MS;

describe("isAccountManagerInactiveForRotation", () => {
  it("does not warn when there is no recorded activity", () => {
    expect(isAccountManagerInactiveForRotation(undefined, NOW)).toBe(false);
    expect(isAccountManagerInactiveForRotation(null, NOW)).toBe(false);
  });

  it("warns when the manager was added long ago and never used", () => {
    expect(
      isAccountManagerInactiveForRotation(
        { firstSeenAt: tenDaysAgo, neverUsed: true },
        NOW
      )
    ).toBe(true);
  });

  it("does not warn for a recently added, never-used manager", () => {
    expect(
      isAccountManagerInactiveForRotation(
        { firstSeenAt: threeDaysAgo, neverUsed: true },
        NOW
      )
    ).toBe(false);
  });

  it("prefers the newest observed usage over addedAt", () => {
    expect(
      isAccountManagerInactiveForRotation(
        { firstSeenAt: tenDaysAgo, lastUsedAt: threeDaysAgo },
        NOW
      )
    ).toBe(false);
  });

  it("warns when the last observed usage is stale", () => {
    expect(
      isAccountManagerInactiveForRotation(
        { firstSeenAt: tenDaysAgo, lastUsedAt: NOW - 8 * DAY_MS },
        NOW
      )
    ).toBe(true);
  });

  it("neverUsed overrides a stale usage timestamp", () => {
    expect(
      isAccountManagerInactiveForRotation(
        { firstSeenAt: tenDaysAgo, lastUsedAt: threeDaysAgo, neverUsed: true },
        NOW
      )
    ).toBe(true);
  });

  it("falls back to addedAt when no usage was observed", () => {
    expect(
      isAccountManagerInactiveForRotation({ firstSeenAt: tenDaysAgo }, NOW)
    ).toBe(true);
    expect(
      isAccountManagerInactiveForRotation({ firstSeenAt: threeDaysAgo }, NOW)
    ).toBe(false);
  });
});
