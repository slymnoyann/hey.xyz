import { describe, expect, it } from "vitest";
import { HIDDEN_GROUP_ADDRESSES } from "@/data/hiddenGroups";
import { SUGGESTED_GROUP_ADDRESSES } from "@/data/suggestedGroups";
import { isHiddenGroup, withoutHiddenGroups } from "@/helpers/hiddenGroups";

describe("hiddenGroups", () => {
  it("hides look-alikes whatever the address casing", () => {
    expect(
      withoutHiddenGroups([
        { address: HIDDEN_GROUP_ADDRESSES[0].toLowerCase() },
        { address: "0x2652CC52E18b5a91Ed45b2cAaB2bfFeDdf064e44" }
      ])
    ).toEqual([{ address: "0x2652CC52E18b5a91Ed45b2cAaB2bfFeDdf064e44" }]);
  });

  it("never hides a suggested community", () => {
    expect(SUGGESTED_GROUP_ADDRESSES.some(isHiddenGroup)).toBe(false);
  });
});
