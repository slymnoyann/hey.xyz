import { describe, expect, it } from "vitest";
import { validateAttachmentFiles } from "@/helpers/validateAttachmentFiles";

const file = (name: string, type: string) => new File(["x"], name, { type });
const png = file("a.png", "image/png");
const mp4 = file("a.mp4", "video/mp4");

describe("validateAttachmentFiles", () => {
  it("accepts images up to the limit", () => {
    expect(validateAttachmentFiles([png, png], [])).toBeNull();
    expect(validateAttachmentFiles(Array(9).fill(png), [])).toBe("count");
  });

  it("rejects unsupported files", () => {
    expect(
      validateAttachmentFiles([file("a.pdf", "application/pdf")], [])
    ).toBe("type");
  });

  it("never mixes images with video", () => {
    expect(validateAttachmentFiles([png], [{ type: "Video" }])).toBe("count");
    expect(validateAttachmentFiles([mp4], [{ type: "Image" }])).toBe("count");
    expect(validateAttachmentFiles([mp4], [])).toBeNull();
  });
});
