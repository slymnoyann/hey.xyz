import { describe, expect, it } from "vitest";
import {
  estimateMarkupTextHeightPx,
  getFeedAttachmentImageFrameHeightPx,
  getFeedLinkPreviewRichHeightPx
} from "@/data/feedItemSizeEstimate";

describe("estimateMarkupTextHeightPx", () => {
  it("treats a single newline and adjacent paragraphs as stacked lines", () => {
    const softBreakContent = [
      "NOBODY CARES",
      "Nobody cares...",
      "Work hard.",
      "Work smart.",
      "Make money.",
      "Stay fit."
    ].join("\n");
    const paragraphContent = softBreakContent.split("\n").join("\n\n");

    const softBreakHeight = estimateMarkupTextHeightPx(
      softBreakContent,
      "desktop",
      false
    );
    const paragraphHeight = estimateMarkupTextHeightPx(
      paragraphContent,
      "desktop",
      false
    );

    expect(softBreakHeight).toBe(6 * 21);
    expect(paragraphHeight).toBe(6 * 21 + 5 * 21);
  });

  it("treats two adjacent paragraphs with a blank line as three lines", () => {
    expect(
      estimateMarkupTextHeightPx("HEY Polling\n\nTest", "desktop", false)
    ).toBe(3 * 21);
  });

  it("counts a Bluesky blank line as one extra line", () => {
    const height = estimateMarkupTextHeightPx(
      "line1\n\nline2",
      "desktop",
      false
    );

    expect(height).toBe(3 * 21);
  });
});

describe("getFeedAttachmentImageFrameHeightPx", () => {
  it("reserves a 16:9 single-image frame when dimensions are missing", () => {
    expect(getFeedAttachmentImageFrameHeightPx("mobile", 1)).toBe(166);
    expect(getFeedAttachmentImageFrameHeightPx("desktop", 1)).toBe(325);
  });
});

describe("getFeedLinkPreviewRichHeightPx", () => {
  it("reserves the 1.91:1 OG cover plus meta including the mt-3 gap", () => {
    expect(getFeedLinkPreviewRichHeightPx()).toBe(12 + 303 + 124);
  });
});
