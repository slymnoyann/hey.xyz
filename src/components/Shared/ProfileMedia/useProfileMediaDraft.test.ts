import { describe, expect, it } from "vitest";
import {
  checkProfileImage,
  PROFILE_IMAGE_MAX_BYTES
} from "./useProfileMediaDraft";

describe("checkProfileImage", () => {
  it("accepts PNG, JPG, GIF and WEBP up to the size limit", () => {
    for (const type of ["image/png", "image/jpeg", "image/gif", "image/webp"]) {
      expect(checkProfileImage({ size: 1024, type })).toBeNull();
    }
    expect(
      checkProfileImage({ size: PROFILE_IMAGE_MAX_BYTES, type: "image/png" })
    ).toBeNull();
  });

  it("rejects other file types", () => {
    expect(checkProfileImage({ size: 10, type: "text/plain" })).toBe(
      "unsupported"
    );
    expect(checkProfileImage({ size: 10, type: "image/svg+xml" })).toBe(
      "unsupported"
    );
  });

  it("rejects images over the size limit", () => {
    expect(
      checkProfileImage({
        size: PROFILE_IMAGE_MAX_BYTES + 1,
        type: "image/jpeg"
      })
    ).toBe("tooLarge");
  });
});
