import { describe, expect, it } from "vitest";
import { readableImageUrl } from "@/helpers/copyElementAsPng";

describe("readableImageUrl", () => {
  it("takes Coinbase stock logos from this origin", () => {
    expect(
      readableImageUrl(
        "https://api.coinbase.com/v1/tokenized-stocks/images/METAc.png"
      )
    ).toBe("/stock-logo/METAc.png");
  });

  it("leaves every other picture where it is", () => {
    const avatar = "https://ik.imagekit.io/lens/tr:w-300/abc";
    expect(readableImageUrl(avatar)).toBe(avatar);
  });
});
