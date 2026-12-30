import { expect, it } from "vitest";
import { resolvePublishFee } from "./publish/resolvePublishFee";
import { getSocialPaymentPostRuleV2FeeWei } from "./socialPaymentActionTypes";

it("uses the current root post rule without a hardcoded fee", () => {
  expect(resolvePublishFee().publishFeeWei).toBe(
    getSocialPaymentPostRuleV2FeeWei()
  );
});
