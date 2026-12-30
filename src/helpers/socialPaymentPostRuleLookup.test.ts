import { describe, expect, it } from "vitest";
import { CONTRACTS } from "@/data/contracts";
import {
  isSocialPaymentPostRule,
  isSocialPaymentPostRuleV1OrLegacyAddress,
  isSocialPaymentPostRuleV2Address
} from "@/helpers/socialPaymentPostRuleLookup";
import { PostRuleType } from "@/indexer/generated";

describe("socialPaymentPostRuleLookup", () => {
  it("recognizes V2, V1, and legacy rule addresses", () => {
    expect(
      isSocialPaymentPostRule({
        address: CONTRACTS.socialPaymentPostRule,
        type: PostRuleType.Unknown
      })
    ).toBe(true);
    expect(
      isSocialPaymentPostRule({
        address: CONTRACTS.socialPaymentPostRuleV2Previous,
        type: PostRuleType.Unknown
      })
    ).toBe(true);
    expect(
      isSocialPaymentPostRule({
        address: CONTRACTS.socialPaymentPostRuleV1,
        type: PostRuleType.Unknown
      })
    ).toBe(true);
    expect(
      isSocialPaymentPostRule({
        address: CONTRACTS.socialPaymentPostRuleLegacy,
        type: PostRuleType.Unknown
      })
    ).toBe(true);
  });

  it("attaches only the current V2 as socialPaymentPostRule", () => {
    expect(CONTRACTS.socialPaymentPostRule.toLowerCase()).toBe(
      "0xaf9f4b0586183ad2eeef22086835c83a455a2719"
    );
    expect(
      isSocialPaymentPostRuleV2Address(CONTRACTS.socialPaymentPostRule)
    ).toBe(true);
    expect(
      isSocialPaymentPostRuleV2Address(
        CONTRACTS.socialPaymentPostRuleV2Previous
      )
    ).toBe(true);
    expect(
      isSocialPaymentPostRuleV2Address(CONTRACTS.socialPaymentPostRuleV1)
    ).toBe(false);
    expect(
      isSocialPaymentPostRuleV1OrLegacyAddress(
        CONTRACTS.socialPaymentPostRuleV1
      )
    ).toBe(true);
    expect(
      isSocialPaymentPostRuleV1OrLegacyAddress(
        CONTRACTS.socialPaymentPostRuleLegacy
      )
    ).toBe(true);
    expect(
      isSocialPaymentPostRuleV1OrLegacyAddress(CONTRACTS.socialPaymentPostRule)
    ).toBe(false);
  });

  it("rejects unknown unknown-rules", () => {
    expect(
      isSocialPaymentPostRule({
        address: "0x1111111111111111111111111111111111111111",
        type: PostRuleType.Unknown
      })
    ).toBe(false);
  });
});
