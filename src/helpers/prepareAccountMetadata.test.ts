import { describe, expect, it } from "vitest";
import prepareAccountMetadata from "./prepareAccountMetadata";

const saved = {
  metadata: {
    attributes: [],
    bio: "Old bio",
    coverPicture: "lens://old-cover",
    name: "Old name",
    picture: "lens://old-picture"
  }
};

describe("prepareAccountMetadata", () => {
  it("keeps saved images when the form sends none", () => {
    const result = prepareAccountMetadata(saved, {
      attributes: {},
      bio: "Old bio",
      name: "Old name"
    });

    expect(result.picture).toBe("lens://old-picture");
    expect(result.coverPicture).toBe("lens://old-cover");
  });

  it("removes the cover when the form sends an empty one", () => {
    const result = prepareAccountMetadata(saved, {
      attributes: {},
      coverPicture: ""
    });

    expect(result.coverPicture).toBeUndefined();
    expect(result.picture).toBe("lens://old-picture");
  });

  it("clears a bio the form sent empty, but keeps one it did not send", () => {
    expect(
      prepareAccountMetadata(saved, { attributes: {}, bio: "" }).bio
    ).toBeUndefined();
    expect(prepareAccountMetadata(saved, { attributes: {} }).bio).toBe(
      "Old bio"
    );
  });
});
