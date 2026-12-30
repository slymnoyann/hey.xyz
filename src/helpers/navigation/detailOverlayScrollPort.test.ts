import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getScrollPreserveKeepAliveLayer,
  resolveDetailOverlayPortContent,
  shouldPreserveMainColumnScrollUnderOverlay
} from "@/helpers/navigation/detailOverlayScrollPort";
import {
  clearHomeKeepAliveOrigin,
  rememberHomeKeepAliveOrigin
} from "@/helpers/navigation/homeKeepAlivePaths";
import { clearKeepAliveScrollLayer } from "@/helpers/navigation/keepAliveScrollLayer";
import {
  clearPostKeepAliveOrigin,
  rememberPostKeepAliveOrigin
} from "@/helpers/navigation/postKeepAlivePaths";
import {
  clearProfileKeepAliveOrigin,
  rememberProfileKeepAliveOrigin
} from "@/helpers/navigation/profileKeepAlivePaths";

describe("detailOverlayScrollPort", () => {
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
    clearProfileKeepAliveOrigin();
    clearPostKeepAliveOrigin();
    clearKeepAliveScrollLayer();
    vi.unstubAllGlobals();
  });

  it("does not open a port without keep-alive origin", () => {
    expect(resolveDetailOverlayPortContent("/posts/abc")).toBeNull();
    expect(resolveDetailOverlayPortContent("/u/alice")).toBeNull();
    expect(shouldPreserveMainColumnScrollUnderOverlay("/posts/abc")).toBe(
      false
    );
  });

  it("opens a post port over home keep-alive", () => {
    rememberHomeKeepAliveOrigin("/");

    expect(resolveDetailOverlayPortContent("/posts/abc")).toBe("post");
    expect(getScrollPreserveKeepAliveLayer("/posts/abc")).toBe("home");
  });

  it("opens a profile port over home keep-alive", () => {
    rememberHomeKeepAliveOrigin("/");

    expect(resolveDetailOverlayPortContent("/u/alice")).toBe("profile");
    expect(getScrollPreserveKeepAliveLayer("/u/alice")).toBe("home");
  });

  it("opens a group port over home keep-alive", () => {
    rememberHomeKeepAliveOrigin("/");

    const groupPath = "/g/0x1A20433d1C079EF898Ab1e8b541184213aE3B3Fd";

    expect(resolveDetailOverlayPortContent(groupPath)).toBe("group");
    expect(getScrollPreserveKeepAliveLayer(groupPath)).toBe("home");
    expect(resolveDetailOverlayPortContent(`${groupPath}/members`)).toBeNull();
  });

  it("prefers last-active profile underlay when both origins exist", () => {
    rememberHomeKeepAliveOrigin("/");
    rememberProfileKeepAliveOrigin("/u/alice");

    expect(resolveDetailOverlayPortContent("/posts/abc")).toBe("post");
    expect(getScrollPreserveKeepAliveLayer("/posts/abc")).toBe("profile");
  });

  it("preserves home when it is the last-active layer with both origins", () => {
    rememberProfileKeepAliveOrigin("/u/alice");
    rememberHomeKeepAliveOrigin("/");

    expect(resolveDetailOverlayPortContent("/posts/abc")).toBe("post");
    expect(getScrollPreserveKeepAliveLayer("/posts/abc")).toBe("home");
  });

  it("preserves profile scroll when post opens from profile without home", () => {
    rememberProfileKeepAliveOrigin("/u/alice");

    expect(resolveDetailOverlayPortContent("/posts/abc")).toBe("post");
    expect(getScrollPreserveKeepAliveLayer("/posts/abc")).toBe("profile");
  });

  it("keeps the profile overlay port when a post stay-alive origin exists", () => {
    rememberHomeKeepAliveOrigin("/");
    rememberPostKeepAliveOrigin("/posts/abc");

    expect(resolveDetailOverlayPortContent("/u/alice")).toBe("profile");
    expect(getScrollPreserveKeepAliveLayer("/u/alice")).toBe("home");
  });
});
