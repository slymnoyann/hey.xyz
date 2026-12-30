import { describe, expect, it } from "vitest";
import {
  extractStaleAssetUrl,
  isStaleAssetError,
  isStaleChunkResponse
} from "./registerStaleAssetReload";

describe("isStaleAssetError", () => {
  it("matches dynamic import and MIME failures", () => {
    expect(
      isStaleAssetError(
        new Error("Failed to fetch dynamically imported module: /assets/x.js")
      )
    ).toBe(true);
    expect(
      isStaleAssetError(
        new Error(
          'Expected a JavaScript module script but the server responded with a MIME type of "text/html"'
        )
      )
    ).toBe(true);
    expect(isStaleAssetError(new Error("Loading chunk index-abc failed"))).toBe(
      true
    );
  });

  it("ignores unrelated errors", () => {
    expect(isStaleAssetError(new Error("Network request failed"))).toBe(false);
    expect(isStaleAssetError(null)).toBe(false);
  });

  it("matches a minified TypeError from a chunk that evaluated out of order", () => {
    expect(isStaleAssetError(new TypeError("i is not a function"))).toBe(true);
    expect(isStaleAssetError(new Error("Minified React error #130"))).toBe(
      true
    );
  });
});

describe("extractStaleAssetUrl", () => {
  it("pulls the chunk URL out of the runtime message", () => {
    expect(
      extractStaleAssetUrl(
        new Error(
          "Failed to fetch dynamically imported module: https://hey.xyz/assets/Post-abc12345.js"
        )
      )
    ).toBe("https://hey.xyz/assets/Post-abc12345.js");
  });

  it("keeps a query string and accepts CSS", () => {
    expect(
      extractStaleAssetUrl(
        "Unable to preload CSS for https://hey.xyz/assets/Audio-abc.css?v=2"
      )
    ).toBe("https://hey.xyz/assets/Audio-abc.css?v=2");
  });

  it("accepts dev module URLs that Vite serves as .tsx", () => {
    expect(
      extractStaleAssetUrl(
        new TypeError(
          "Failed to fetch dynamically imported module: http://localhost:4783/src/components/Composer/ModalComposer.tsx?t=1792331543112"
        )
      )
    ).toBe(
      "http://localhost:4783/src/components/Composer/ModalComposer.tsx?t=1792331543112"
    );
  });

  it("returns null when the message has no asset URL", () => {
    expect(extractStaleAssetUrl(new Error("Failed to fetch"))).toBeNull();
    expect(extractStaleAssetUrl(null)).toBeNull();
  });
});

describe("isStaleChunkResponse", () => {
  const jsUrl = "https://hey.xyz/assets/Post-abc12345.js";

  it("treats 404/410 as a missing chunk", () => {
    expect(isStaleChunkResponse(jsUrl, 404, "text/html")).toBe(true);
    expect(isStaleChunkResponse(jsUrl, 410, "text/plain")).toBe(true);
  });

  it("treats an HTML body for a JS chunk as stale", () => {
    expect(isStaleChunkResponse(jsUrl, 200, "text/html; charset=utf-8")).toBe(
      true
    );
  });

  it("keeps the tab when the chunk exists", () => {
    expect(
      isStaleChunkResponse(jsUrl, 200, "text/javascript; charset=utf-8")
    ).toBe(false);
  });

  it("does not reload on origin errors", () => {
    expect(isStaleChunkResponse(jsUrl, 502, "text/html")).toBe(false);
    expect(isStaleChunkResponse(jsUrl, 503, "text/plain")).toBe(false);
  });

  it("does not treat a CSS 200 as a stale chunk", () => {
    expect(
      isStaleChunkResponse(
        "https://hey.xyz/assets/Audio-abc.css",
        200,
        "text/css"
      )
    ).toBe(false);
  });
});
