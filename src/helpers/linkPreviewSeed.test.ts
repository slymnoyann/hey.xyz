import { afterEach, describe, expect, it, vi } from "vitest";
import { readSeededLinkPreview } from "@/helpers/linkPreviewSeed";

describe("readSeededLinkPreview", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("tells a stored card, a known miss and an unknown link apart", () => {
    vi.stubGlobal("window", {
      __HEY_SV_SEED__: {
        u: { "a.com/b?c=1": { title: "A" }, "none.com": null }
      }
    });

    expect(readSeededLinkPreview("https://A.com/b/?c=1#x")).toEqual({
      title: "A"
    });
    expect(readSeededLinkPreview("https://none.com/")).toBeNull();
    expect(readSeededLinkPreview("https://other.com")).toBeUndefined();
    expect(readSeededLinkPreview("not a url")).toBeUndefined();
  });

  it("is unknown without a server view", () => {
    vi.stubGlobal("window", {});
    expect(readSeededLinkPreview("https://a.com")).toBeUndefined();
  });
});
