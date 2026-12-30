import { describe, expect, it } from "vitest";
import {
  getFeedAttachmentNaturalSizeCacheKey,
  readFeedAttachmentNaturalSize,
  writeFeedAttachmentNaturalSize
} from "@/helpers/feedAttachmentNaturalSizeCache";

describe("feedAttachmentNaturalSizeCache", () => {
  it("shares measured size across Lens width variants of the same asset", () => {
    const feedUri =
      "https://ik.imagekit.io/lens/tr:w-520/7b9f6d7903693daa59036d9d5af365129ea1aae9bcb955e3c3850fe534bd870f";
    const detailUri =
      "https://ik.imagekit.io/lens/tr:w-1000/7b9f6d7903693daa59036d9d5af365129ea1aae9bcb955e3c3850fe534bd870f";

    expect(getFeedAttachmentNaturalSizeCacheKey(feedUri)).toBe(
      getFeedAttachmentNaturalSizeCacheKey(detailUri)
    );

    writeFeedAttachmentNaturalSize(feedUri, { height: 725, width: 2170 });

    expect(readFeedAttachmentNaturalSize(detailUri)).toEqual({
      height: 725,
      width: 2170
    });
  });
});
