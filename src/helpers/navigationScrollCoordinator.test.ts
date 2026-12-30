import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  isFeedTabChange,
  resolveLayoutScrollAuthority,
  ScrollAuthority
} from "@/helpers/navigationScrollCoordinator";

const at = (pathname: string, search = "") => ({ pathname, search });

describe("isFeedTabChange", () => {
  it("knows a home or profile tab by its query", () => {
    expect(isFeedTabChange(at("/"), at("/", "?tab=following"), "REPLACE")).toBe(
      true
    );
    expect(
      isFeedTabChange(
        at("/u/hey", "?tab=feed"),
        at("/u/hey", "?tab=replies"),
        "REPLACE"
      )
    ).toBe(true);
  });

  it("lets everything else start at the top", () => {
    // The page's own link once more.
    expect(isFeedTabChange(at("/u/hey"), at("/u/hey"), "REPLACE")).toBe(false);
    expect(
      isFeedTabChange(at("/u/hey"), at("/u/lens", "?tab=media"), "REPLACE")
    ).toBe(false);
    expect(
      isFeedTabChange(at("/u/hey"), at("/u/hey", "?tab=media"), "PUSH")
    ).toBe(false);
    expect(
      isFeedTabChange(at("/search"), at("/search", "?q=x"), "REPLACE")
    ).toBe(false);
    expect(isFeedTabChange(null, at("/", "?tab=x"), "REPLACE")).toBe(false);
  });
});

describe("resolveLayoutScrollAuthority", () => {
  beforeEach(() => {
    vi.stubGlobal("sessionStorage", { getItem: () => null, length: 0 });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("leaves a tab change to the page", () => {
    expect(
      resolveLayoutScrollAuthority({
        isTabChange: true,
        navigationType: "REPLACE" as never,
        pathname: "/u/hey"
      })
    ).toBe(ScrollAuthority.TAB_PLACE);
  });

  it("sends a new page to its top", () => {
    expect(
      resolveLayoutScrollAuthority({
        navigationType: "PUSH" as never,
        pathname: "/stock"
      })
    ).toBe(ScrollAuthority.LAYOUT_RESET);
  });
});
