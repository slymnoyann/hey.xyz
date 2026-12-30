import { describe, expect, it } from "vitest";
import { CONTRACTS } from "@/data/contracts";
import { isPostEmbeddable } from "@/helpers/isPostEmbeddable";
import { PostRuleType } from "@/indexer/generated";

describe("isPostEmbeddable", () => {
  it("returns false for missing or deleted posts", () => {
    expect(isPostEmbeddable(null)).toBe(false);
    expect(isPostEmbeddable({ isDeleted: true })).toBe(false);
  });

  it("returns true for public posts without visibility rules", () => {
    expect(
      isPostEmbeddable({ isDeleted: false, rules: { anyOf: [], required: [] } })
    ).toBe(true);
  });

  it("returns false for followers-only rules", () => {
    expect(
      isPostEmbeddable({
        isDeleted: false,
        rules: {
          anyOf: [],
          required: [{ address: "0x1", type: PostRuleType.FollowersOnly }]
        }
      })
    ).toBe(false);
  });

  it("allows social payment post rules", () => {
    expect(
      isPostEmbeddable({
        isDeleted: false,
        rules: {
          anyOf: [
            {
              address: CONTRACTS.socialPaymentPostRule,
              type: PostRuleType.Unknown
            }
          ],
          required: []
        }
      })
    ).toBe(true);
  });

  it("allows V1 social payment post rules", () => {
    expect(
      isPostEmbeddable({
        isDeleted: false,
        rules: {
          anyOf: [],
          required: [
            {
              address: CONTRACTS.socialPaymentPostRuleV1,
              type: PostRuleType.Unknown
            }
          ]
        }
      })
    ).toBe(true);
  });

  it("returns false for unknown non-social-payment rules", () => {
    expect(
      isPostEmbeddable({
        isDeleted: false,
        rules: {
          anyOf: [{ address: "0xabc", type: PostRuleType.Unknown }],
          required: []
        }
      })
    ).toBe(false);
  });
});
