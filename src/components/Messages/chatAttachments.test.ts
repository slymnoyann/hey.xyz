import { describe, expect, it } from "vitest";
import {
  chatAttachmentProblemOf,
  chatFileNameOf,
  chatImageMimeOf,
  chatPreviewThatFits,
  isSafeChatPreview
} from "./chatAttachments";
import { MAX_CHAT_ATTACHMENT_BYTES } from "./chatClient";

const preview = (length: number) =>
  `data:image/jpeg;base64,${"A".repeat(length - "data:image/jpeg;base64,".length)}`;

describe("chat attachments", () => {
  it("cleans file names and keeps the extension within 255 bytes", () => {
    expect(chatFileNameOf("a/b\\c\u0001.png")).toBe("a_b_c_.png");
    expect(chatFileNameOf("   ")).toBe("file");

    const long = chatFileNameOf(`${"ğ".repeat(200)}.jpeg`);
    expect(new TextEncoder().encode(long).length).toBeLessThanOrEqual(255);
    expect(long.endsWith(".jpeg")).toBe(true);
  });

  it("shows only raster images inline, never SVG or HTML", () => {
    expect(chatImageMimeOf("photo.JPG")).toBe("image/jpeg");
    expect(chatImageMimeOf("vector.svg")).toBeNull();
    expect(chatImageMimeOf("page.html")).toBeNull();
    expect(isSafeChatPreview("data:image/svg+xml;base64,PHN2Zz4=")).toBe(false);
    expect(isSafeChatPreview("javascript:alert(1)")).toBe(false);
    expect(isSafeChatPreview(preview(200))).toBe(true);
  });

  it("refuses empty and oversized files", () => {
    expect(chatAttachmentProblemOf(new Blob([]))).toBe("empty");
    expect(chatAttachmentProblemOf(new Blob(["x"]))).toBeNull();
    expect(
      chatAttachmentProblemOf({ size: MAX_CHAT_ATTACHMENT_BYTES + 1 } as Blob)
    ).toBe("tooLarge");
  });

  it("drops a thumbnail that no longer fits beside the caption", () => {
    expect(chatPreviewThatFits(preview(6000), "hi", "a.png")).toBe(
      preview(6000)
    );
    expect(
      chatPreviewThatFits(preview(12_000), "x".repeat(2000), "a.png")
    ).toBeUndefined();
    expect(chatPreviewThatFits(preview(12_600), "", "a.png")).toBeUndefined();
  });
});
