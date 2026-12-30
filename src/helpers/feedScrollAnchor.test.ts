import { describe, expect, it } from "vitest";
import {
  FEED_SCROLL_RESTORE_TOLERANCE_PX,
  isPopFeedScrollAnchorVisuallyRestored,
  shouldAbandonPendingPopFeedScrollAnchor
} from "@/helpers/feedScrollAnchor";

describe("pop feed scroll anchor helpers", () => {
  it("treats scrollY within tolerance as visually restored", () => {
    const anchor = { scrollY: 500 };

    expect(
      isPopFeedScrollAnchorVisuallyRestored(anchor, {
        scrollTop: 500 + FEED_SCROLL_RESTORE_TOLERANCE_PX - 1
      } as HTMLElement)
    ).toBe(true);
  });

  it("abandons pending anchor when user scrolls far past restore target", () => {
    const anchor = { scrollY: 500 };

    expect(
      shouldAbandonPendingPopFeedScrollAnchor(
        anchor,
        anchor.scrollY + FEED_SCROLL_RESTORE_TOLERANCE_PX * 2 + 1
      )
    ).toBe(true);
  });

  it("does not abandon pending anchor when user remains near restore target", () => {
    const anchor = { scrollY: 500 };

    expect(
      shouldAbandonPendingPopFeedScrollAnchor(
        anchor,
        anchor.scrollY + FEED_SCROLL_RESTORE_TOLERANCE_PX
      )
    ).toBe(false);
  });
});
