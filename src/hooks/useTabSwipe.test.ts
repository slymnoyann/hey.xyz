import { describe, expect, it } from "vitest";
import { tabPanelEnterFrom } from "@/hooks/useTabSwipe";

describe("tabPanelEnterFrom", () => {
  const order = ["following", "discover", "all"];

  it("brings a tab in from the side its name stands on", () => {
    expect(tabPanelEnterFrom(order, "discover", "all")).toBe("24px");
    expect(tabPanelEnterFrom(order, "discover", "following")).toBe("-24px");
  });
});
