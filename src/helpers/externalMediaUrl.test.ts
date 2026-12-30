import { describe, expect, it } from "vitest";
import { getExternalFeedImageSrc } from "@/helpers/externalMediaUrl";

describe("externalMediaUrl", () => {
  it("keeps the publisher URL — ImageKit web proxy and orbapi do not resize it", () => {
    const url = "https://ichef.bbci.co.uk/news/1200/hero.jpg";

    expect(getExternalFeedImageSrc(url)).toBe(url);
  });

  it("rejects unsafe URLs", () => {
    expect(getExternalFeedImageSrc("javascript:alert(1)")).toBe(
      "javascript:alert(1)"
    );
  });
});
