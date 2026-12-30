import { afterEach, describe, expect, it, vi } from "vitest";
import { hideHeyVisibleLcpStandIns } from "@/helpers/hideHeyVisibleLcpStandIns";

describe("hideHeyVisibleLcpStandIns", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("hides SSR content-image and watch-video stand-ins", () => {
    const imageStyle = { setProperty: vi.fn() };
    const videoStyle = { setProperty: vi.fn() };
    const image = {
      hidden: false,
      style: imageStyle
    };
    const video = {
      hidden: false,
      style: videoStyle
    };
    const prerender = {
      hidden: false,
      style: { setProperty: vi.fn() }
    };
    const shell = {
      querySelectorAll: (selector: string) => {
        expect(selector).toBe(
          "[data-hey-content-image], [data-hey-watch-video], [data-hey-cover-image]"
        );
        return [image, video];
      }
    };

    vi.stubGlobal("document", {
      getElementById: (id: string) => (id === "_hey_" ? shell : null)
    });

    hideHeyVisibleLcpStandIns();

    expect(image.hidden).toBe(true);
    expect(imageStyle.setProperty).toHaveBeenCalledWith(
      "display",
      "none",
      "important"
    );
    expect(video.hidden).toBe(true);
    expect(videoStyle.setProperty).toHaveBeenCalledWith(
      "display",
      "none",
      "important"
    );
    expect(prerender.hidden).toBe(false);
  });

  it("no-ops without the Hey shell", () => {
    vi.stubGlobal("document", {
      getElementById: () => null
    });

    expect(() => hideHeyVisibleLcpStandIns()).not.toThrow();
  });
});
