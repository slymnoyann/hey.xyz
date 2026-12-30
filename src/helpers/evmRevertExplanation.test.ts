import { describe, expect, it } from "vitest";
import {
  decodeRevertReasonLabel,
  INVALID_MSG_SENDER_REVERT_SELECTOR,
  isLikelyDuplicateConfigureRevert,
  REQUIRED_RULE_REVERTED_SELECTOR,
  ZERO_ADDRESS_REVERT_SELECTOR
} from "@/helpers/evmRevertExplanation";

describe("evmRevertExplanation", () => {
  it("decodes known revert selectors", () => {
    expect(
      decodeRevertReasonLabel({
        data: INVALID_MSG_SENDER_REVERT_SELECTOR
      })
    ).toBe("InvalidMsgSender");

    expect(
      decodeRevertReasonLabel({
        data: REQUIRED_RULE_REVERTED_SELECTOR
      })
    ).toBe("RequiredRuleReverted");

    expect(
      decodeRevertReasonLabel({
        data: ZERO_ADDRESS_REVERT_SELECTOR
      })
    ).toBe("ZeroAddress");
  });

  it("detects duplicate configure revert hints", () => {
    expect(
      isLikelyDuplicateConfigureRevert(
        new Error("Post action already configured for this publication")
      )
    ).toBe(true);

    expect(
      isLikelyDuplicateConfigureRevert(new Error("execution reverted"))
    ).toBe(false);
  });
});
