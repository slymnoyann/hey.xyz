import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { rememberHomeKeepAliveOrigin } from "@/helpers/navigation/homeKeepAlivePaths";
import {
  canGoBackInApp,
  shouldHomeRestoreFeedFromDetailOverlay
} from "@/helpers/navigation/navigateBackFromPostDetailOverlay";

describe("canGoBackInApp", () => {
  const withHistory = (length: number, state: unknown): boolean => {
    vi.stubGlobal("window", { history: { length, state } });

    return canGoBackInApp();
  };

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("does not take the page the reader came from for one of ours", () => {
    // A post opened from a search result: the result page is behind it.
    expect(withHistory(5, { idx: 0 })).toBe(false);
    expect(withHistory(6, { idx: 1 })).toBe(true);
  });

  it("falls back to the length where the router keeps no index", () => {
    expect(withHistory(1, null)).toBe(false);
    expect(withHistory(2, null)).toBe(true);
  });
});

describe("shouldHomeRestoreFeedFromDetailOverlay", () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      removeItem: (key: string) => {
        store.delete(key);
      },
      setItem: (key: string, value: string) => {
        store.set(key, value);
      }
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("pops home from post overlay when home keep-alive exists", () => {
    rememberHomeKeepAliveOrigin("/");

    expect(shouldHomeRestoreFeedFromDetailOverlay("/posts/abc", "/")).toBe(
      true
    );
  });

  it("pops home from profile overlay when home keep-alive exists", () => {
    rememberHomeKeepAliveOrigin("/");

    expect(shouldHomeRestoreFeedFromDetailOverlay("/u/alice", "/")).toBe(true);
  });

  it("pops home from group overlay when home keep-alive exists", () => {
    rememberHomeKeepAliveOrigin("/");

    expect(
      shouldHomeRestoreFeedFromDetailOverlay(
        "/g/0x1A20433d1C079EF898Ab1e8b541184213aE3B3Fd",
        "/"
      )
    ).toBe(true);
  });

  it("does not pop without home keep-alive", () => {
    expect(shouldHomeRestoreFeedFromDetailOverlay("/posts/abc", "/")).toBe(
      false
    );
    expect(shouldHomeRestoreFeedFromDetailOverlay("/u/alice", "/")).toBe(false);
  });

  it("ignores non-home targets", () => {
    rememberHomeKeepAliveOrigin("/");

    expect(
      shouldHomeRestoreFeedFromDetailOverlay("/posts/abc", "/explore")
    ).toBe(false);
  });

  it("pops only when directly one history step past home, not from nested overlays", () => {
    const historyState = { idx: 0 };
    vi.stubGlobal("window", {
      history: {
        get state() {
          return historyState;
        }
      }
    });

    rememberHomeKeepAliveOrigin("/");

    // `/` (idx 0) -> `/u/clara` (idx 1): direct child pops to Home
    historyState.idx = 1;
    expect(shouldHomeRestoreFeedFromDetailOverlay("/u/clara", "/")).toBe(true);

    // `/` (idx 0) -> `/u/clara` (idx 1) -> `/u/hey` (idx 2): Home must navigate to `/`
    historyState.idx = 2;
    expect(shouldHomeRestoreFeedFromDetailOverlay("/u/hey", "/")).toBe(false);
  });
});
