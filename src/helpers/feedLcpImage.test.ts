import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildFeedLcpImageSizes,
  hasOverlappingImagePreloadUrl,
  pickResponsivePreloadHref,
  pickSrcSetCandidateByDpr,
  preloadFeedAttachmentLcpImage,
  preloadFeedLcpImage,
  resolveCoverLcpPreload,
  resolveFeedLcpDesktopCssWidthPx,
  resolveFeedLcpPreload
} from "@/helpers/feedLcpImage";

describe("pickResponsivePreloadHref", () => {
  it("picks the 780w candidate on a 2x phone", () => {
    expect(
      pickResponsivePreloadHref({
        desktopCssWidthPx: 577,
        desktopSrc: "desktop",
        devicePixelRatio: 2,
        mobileDescriptorPx: 780,
        mobileSrc: "mobile",
        sizesMaxWidthPx: 640,
        viewportWidthPx: 390
      })
    ).toBe("mobile");
  });

  it("picks the 1000w candidate on a 2x desktop column", () => {
    expect(
      pickResponsivePreloadHref({
        desktopCssWidthPx: 577,
        desktopSrc: "desktop",
        devicePixelRatio: 2,
        mobileDescriptorPx: 780,
        mobileSrc: "mobile",
        sizesMaxWidthPx: 640,
        viewportWidthPx: 1280
      })
    ).toBe("desktop");
  });

  it("picks 780w on 1x desktop because sizes is 577px", () => {
    expect(
      pickResponsivePreloadHref({
        desktopCssWidthPx: 577,
        desktopSrc: "desktop",
        devicePixelRatio: 1,
        mobileDescriptorPx: 780,
        mobileSrc: "mobile",
        sizesMaxWidthPx: 640,
        viewportWidthPx: 1280
      })
    ).toBe("mobile");
  });
});

describe("resolveFeedLcpPreload", () => {
  it("builds matching href, srcset, and sizes for the painted frame width", () => {
    const preload = resolveFeedLcpPreload(
      "https://cdn.example/m.webp",
      "https://cdn.example/d.webp",
      { desktopCssWidthPx: 398 }
    );

    expect(preload.imagesrcset).toBe(
      "https://cdn.example/m.webp 780w, https://cdn.example/d.webp 1000w"
    );
    expect(preload.imagesizes).toBe(buildFeedLcpImageSizes(398));
    expect(preload.imagesizes).toContain("398px");
    expect(preload.imagesizes).not.toContain("577px");
    expect([
      "https://cdn.example/m.webp",
      "https://cdn.example/d.webp"
    ]).toContain(preload.href);
  });

  it("keeps preload href and img srcset candidate identical at DPR 1/2/3", () => {
    const mobile = "https://cdn.example/m.webp";
    const desktop = "https://cdn.example/d.webp";
    const desktopCssWidthPx = 398;

    for (const dpr of [1, 2, 3] as const) {
      const preload = resolveFeedLcpPreload(mobile, desktop, {
        desktopCssWidthPx,
        devicePixelRatio: dpr,
        viewportWidthPx: 1280
      });
      const imgCandidate = pickSrcSetCandidateByDpr(
        mobile,
        desktop,
        desktopCssWidthPx,
        dpr,
        1280
      );

      expect(preload.href).toBe(imgCandidate);
      expect(preload.imagesrcset).toContain(mobile);
      expect(preload.imagesrcset).toContain(desktop);
      expect(preload.imagesizes).toBe(
        buildFeedLcpImageSizes(desktopCssWidthPx)
      );
    }
  });
});

describe("phone images", () => {
  it("stay on the 780w file at every phone density", () => {
    for (const devicePixelRatio of [1, 2, 2.75, 3, 3.5]) {
      const preload = resolveFeedLcpPreload("mobile", "desktop", {
        devicePixelRatio,
        viewportWidthPx: 390
      });

      expect(preload.href).toBe("mobile");
      // The browser picks by the same slot, so it asks for the same file.
      expect(preload.imagesizes).toContain("(max-width: 640px) 195px");
    }
  });
});

describe("resolveFeedLcpDesktopCssWidthPx", () => {
  it("uses the height-capped square frame (~400) instead of the 577 column", () => {
    const width = resolveFeedLcpDesktopCssWidthPx({
      height: 1080,
      width: 1080
    });

    expect(width).toBeLessThanOrEqual(400);
    expect(width).toBeGreaterThan(350);
  });

  it("keeps landscape frames near the full attachment column", () => {
    const width = resolveFeedLcpDesktopCssWidthPx({
      height: 720,
      width: 1280
    });

    expect(width).toBeGreaterThan(500);
  });
});

describe("resolveCoverLcpPreload", () => {
  it("uses cover descriptors", () => {
    const preload = resolveCoverLcpPreload(
      "https://cdn.example/m.webp",
      "https://cdn.example/d.webp"
    );

    expect(preload.imagesrcset).toBe(
      "https://cdn.example/m.webp 780w, https://cdn.example/d.webp 1350w"
    );
    expect(preload.imagesizes).toContain("1350px");
  });
});

describe("hasOverlappingImagePreloadUrl", () => {
  it("skips a second preload when SSR already has the same URL", () => {
    expect(
      hasOverlappingImagePreloadUrl(
        ["https://cdn.example/d.webp", "https://cdn.example/m.webp"],
        ["https://cdn.example/d.webp"]
      )
    ).toBe(true);
  });

  it("allows a Discover LCP that differs from the featured SSR preload", () => {
    expect(
      hasOverlappingImagePreloadUrl(
        ["https://cdn.example/featured.webp"],
        ["https://cdn.example/discover.webp"]
      )
    ).toBe(false);
  });
});

describe("preloadFeedLcpImage", () => {
  const makeElement = () => {
    const attributes = new Map<string, string>();

    return {
      attributes,
      getAttribute: (name: string) => attributes.get(name) ?? null,
      setAttribute: (name: string, value: string) => {
        attributes.set(name, String(value));
      }
    };
  };

  const installFakeDocument = () => {
    const appended: ReturnType<typeof makeElement>[] = [];

    vi.stubGlobal("document", {
      createElement: () => makeElement(),
      head: {
        appendChild: (element: ReturnType<typeof makeElement>) => {
          appended.push(element);
          return element;
        },
        querySelectorAll: () => appended
      }
    });

    return appended;
  };

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("preloads only the DPR-picked href, matching the LCP img src", () => {
    const appended = installFakeDocument();

    preloadFeedAttachmentLcpImage(
      "https://cdn.example/m.webp",
      "https://cdn.example/d.webp",
      { desktopCssWidthPx: 398, devicePixelRatio: 2, viewportWidthPx: 1280 }
    );

    expect(appended).toHaveLength(1);
    const [link] = appended;
    const expected = pickSrcSetCandidateByDpr(
      "https://cdn.example/m.webp",
      "https://cdn.example/d.webp",
      398,
      2,
      1280
    );
    expect(link?.getAttribute("href")).toBe(expected);
    expect(link?.getAttribute("imagesrcset")).toBeNull();
    expect(link?.getAttribute("fetchpriority")).toBe("high");
  });

  it("drops a prior logo preload so only the LCP href remains", () => {
    const appended = installFakeDocument();
    const logo = {
      attributes: new Map<string, string>([
        ["href", "/logo.png"],
        ["rel", "preload"]
      ]),
      getAttribute: (name: string) =>
        name === "href" ? "/logo.png" : name === "rel" ? "preload" : null,
      remove: () => {
        const index = appended.indexOf(logo as never);
        if (index >= 0) {
          appended.splice(index, 1);
        }
      },
      setAttribute: () => undefined
    };
    appended.push(logo as never);

    preloadFeedLcpImage("https://cdn.example/lcp.webp");

    expect(appended).toHaveLength(1);
    expect(appended[0]?.getAttribute("href")).toBe(
      "https://cdn.example/lcp.webp"
    );
  });

  it("keeps href for a single unresponsive image", () => {
    const appended = installFakeDocument();

    preloadFeedLcpImage("https://cdn.example/gif.mp4");

    expect(appended[0]?.getAttribute("href")).toBe(
      "https://cdn.example/gif.mp4"
    );
    expect(appended[0]?.getAttribute("imagesrcset")).toBeNull();
  });
});
