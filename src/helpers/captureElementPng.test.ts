import { describe, expect, it } from "vitest";
import {
  appendCorsCacheBuster,
  parseBoxShadows
} from "@/helpers/captureElementPng";

describe("parseBoxShadows", () => {
  it("reads a hairline ring and a soft shadow", () => {
    expect(parseBoxShadows("rgba(0, 0, 0, 0.08) 0px 0px 0px 1px")).toEqual([
      { blur: 0, color: "rgba(0, 0, 0, 0.08)", spread: 1, x: 0, y: 0 }
    ]);

    expect(
      parseBoxShadows(
        "rgba(26, 26, 31, 0.03) 0px 1px 2px 0px, rgba(26, 26, 31, 0.04) 0px 2px 8px 0px"
      )
    ).toEqual([
      { blur: 2, color: "rgba(26, 26, 31, 0.03)", spread: 0, x: 0, y: 1 },
      { blur: 8, color: "rgba(26, 26, 31, 0.04)", spread: 0, x: 0, y: 2 }
    ]);
  });

  it("ignores an empty shadow", () => {
    expect(parseBoxShadows("none")).toEqual([]);
    expect(parseBoxShadows("")).toEqual([]);
  });
});

describe("appendCorsCacheBuster", () => {
  it("appends hey_cors=1 to cross-origin http(s) URLs", () => {
    expect(
      appendCorsCacheBuster(
        "https://raw.githubusercontent.com/lifinance/types/main/src/assets/icons/chains/base.svg"
      )
    ).toBe(
      "https://raw.githubusercontent.com/lifinance/types/main/src/assets/icons/chains/base.svg?hey_cors=1"
    );
  });

  it("preserves existing query params and ignores non-http URLs", () => {
    expect(appendCorsCacheBuster("https://example.com/a.svg?v=2")).toBe(
      "https://example.com/a.svg?v=2&hey_cors=1"
    );
    expect(appendCorsCacheBuster("/chains/lens.svg")).toBe("/chains/lens.svg");
    expect(appendCorsCacheBuster("data:image/svg+xml;base64,abc")).toBe(
      "data:image/svg+xml;base64,abc"
    );
  });
});
