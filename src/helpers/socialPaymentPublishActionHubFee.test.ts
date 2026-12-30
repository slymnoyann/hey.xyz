import { describe, expect, it } from "vitest";
import { SocialPaymentActionType } from "@/helpers/socialPaymentAction";
import {
  shouldSkipPublishActionHubFeeForIndexedPublication,
  shouldSkipPublishActionHubFeeForTargetPost
} from "@/helpers/socialPaymentPublishActionHubFee";
import type { PostFragment } from "@/indexer/generated";

describe("shouldSkipPublishActionHubFeeForTargetPost", () => {
  it("skips only when post rule prepay already settled the fee", () => {
    expect(
      shouldSkipPublishActionHubFeeForTargetPost({} as PostFragment, {
        postRulePrepaid: true
      })
    ).toBe(true);
  });

  it("does not skip legacy or monetized targets without prepay", () => {
    expect(shouldSkipPublishActionHubFeeForTargetPost(null)).toBe(false);
    expect(
      shouldSkipPublishActionHubFeeForTargetPost({} as PostFragment, {
        postRulePrepaid: false
      })
    ).toBe(false);
  });
});

describe("shouldSkipPublishActionHubFeeForIndexedPublication", () => {
  it("skips original post fees after V2 post-rule payment", () => {
    expect(
      shouldSkipPublishActionHubFeeForIndexedPublication(
        {
          __typename: "Post",
          id: "200"
        } as PostFragment,
        SocialPaymentActionType.POST,
        { postRulePrepaid: true }
      )
    ).toBe(true);
  });

  it("does not skip original post fees without post-rule payment", () => {
    expect(
      shouldSkipPublishActionHubFeeForIndexedPublication(
        {
          __typename: "Post",
          id: "200"
        } as PostFragment,
        SocialPaymentActionType.POST
      )
    ).toBe(false);
  });

  it("skips interaction fees only after post rule prepay", () => {
    expect(
      shouldSkipPublishActionHubFeeForIndexedPublication(
        {
          __typename: "Repost",
          id: "300"
        } as PostFragment,
        SocialPaymentActionType.REPOST,
        { postRulePrepaid: true }
      )
    ).toBe(true);

    expect(
      shouldSkipPublishActionHubFeeForIndexedPublication(
        {
          __typename: "Repost",
          id: "301"
        } as PostFragment,
        SocialPaymentActionType.REPOST
      )
    ).toBe(false);
  });
});
