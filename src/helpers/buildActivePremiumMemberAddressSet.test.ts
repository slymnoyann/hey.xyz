import { describe, expect, it } from "vitest";
import { PremiumTier } from "@/data/premium";
import { buildActivePremiumMemberAddressSet } from "@/helpers/buildActivePremiumMemberAddressSet";

describe("buildActivePremiumMemberAddressSet", () => {
  it("includes basic, pro, and enterprise active members", () => {
    const set = buildActivePremiumMemberAddressSet([
      {
        address: "0x1111111111111111111111111111111111111111",
        tier: PremiumTier.BASIC
      },
      {
        address: "0x2222222222222222222222222222222222222222",
        tier: PremiumTier.PRO
      },
      {
        address: "0x3333333333333333333333333333333333333333",
        tier: PremiumTier.ENTERPRISE
      }
    ]);

    expect(set.size).toBe(3);
    expect(
      set.has("0x1111111111111111111111111111111111111111".toLowerCase())
    ).toBe(true);
  });

  it("excludes non-premium tiers", () => {
    const set = buildActivePremiumMemberAddressSet([
      {
        address: "0x4444444444444444444444444444444444444444",
        tier: PremiumTier.NONE
      }
    ]);

    expect(set.size).toBe(0);
  });
});
