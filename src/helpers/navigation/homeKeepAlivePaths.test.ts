import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearHomeKeepAliveOrigin,
  hasHomeKeepAliveOrigin,
  rememberHomeKeepAliveOrigin,
  shouldActivateHomeKeepAlive
} from "@/helpers/navigation/homeKeepAlivePaths";

describe("shouldActivateHomeKeepAlive", () => {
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
    clearHomeKeepAliveOrigin();
    vi.unstubAllGlobals();
  });

  it("keeps home active on the home route", () => {
    expect(shouldActivateHomeKeepAlive("/")).toBe(true);
  });

  it("does not keep home under overlays without an origin", () => {
    expect(shouldActivateHomeKeepAlive("/posts/abc")).toBe(false);
    expect(shouldActivateHomeKeepAlive("/u/alice")).toBe(false);
    expect(
      shouldActivateHomeKeepAlive(
        "/g/0x1A20433d1C079EF898Ab1e8b541184213aE3B3Fd"
      )
    ).toBe(false);
  });

  it("keeps home under post and profile when originated from home", () => {
    rememberHomeKeepAliveOrigin("/");

    expect(hasHomeKeepAliveOrigin()).toBe(true);
    expect(shouldActivateHomeKeepAlive("/posts/abc")).toBe(true);
    expect(shouldActivateHomeKeepAlive("/posts/abc/quotes")).toBe(true);
    expect(shouldActivateHomeKeepAlive("/u/alice")).toBe(true);
    expect(shouldActivateHomeKeepAlive("/account/0x123")).toBe(true);
  });

  it("keeps home under community detail when originated from home", () => {
    rememberHomeKeepAliveOrigin("/");

    expect(
      shouldActivateHomeKeepAlive(
        "/g/0x1A20433d1C079EF898Ab1e8b541184213aE3B3Fd"
      )
    ).toBe(true);
    expect(
      shouldActivateHomeKeepAlive(
        "/g/0x1A20433d1C079EF898Ab1e8b541184213aE3B3Fd/members"
      )
    ).toBe(false);
  });

  it("does not keep home on unrelated routes even with an origin", () => {
    rememberHomeKeepAliveOrigin("/");

    expect(shouldActivateHomeKeepAlive("/bookmarks")).toBe(false);
    expect(shouldActivateHomeKeepAlive("/notifications")).toBe(false);
    expect(shouldActivateHomeKeepAlive("/u/alice/followers")).toBe(false);
    expect(shouldActivateHomeKeepAlive("/u/alice/following")).toBe(false);
  });
});
