import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearPostKeepAliveOrigin,
  consumePostOverlayScrollTop,
  getPostKeepAliveOriginPathname,
  parsePostKeepAliveSlug,
  rememberPostKeepAliveOrigin,
  rememberPostOverlayScrollTop,
  shouldActivatePostKeepAlive
} from "@/helpers/navigation/postKeepAlivePaths";

describe("shouldActivatePostKeepAlive", () => {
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
    clearPostKeepAliveOrigin();
    vi.unstubAllGlobals();
  });

  it("keeps the post active on the post route", () => {
    expect(shouldActivatePostKeepAlive("/posts/abc")).toBe(true);
    expect(shouldActivatePostKeepAlive("/posts/abc/quotes")).toBe(true);
  });

  it("does not keep a post under profile without an origin", () => {
    expect(shouldActivatePostKeepAlive("/u/alice")).toBe(false);
    expect(shouldActivatePostKeepAlive("/")).toBe(false);
  });

  it("keeps the last post under profile after originating from that post", () => {
    rememberPostKeepAliveOrigin("/posts/abc");

    expect(getPostKeepAliveOriginPathname()).toBe("/posts/abc");
    expect(shouldActivatePostKeepAlive("/u/alice")).toBe(true);
    expect(shouldActivatePostKeepAlive("/account/0x123")).toBe(true);
  });

  it("does not keep a post on unrelated routes even with an origin", () => {
    rememberPostKeepAliveOrigin("/posts/abc");

    expect(shouldActivatePostKeepAlive("/")).toBe(false);
    expect(shouldActivatePostKeepAlive("/bookmarks")).toBe(false);
    expect(shouldActivatePostKeepAlive("/g/0x1")).toBe(false);
  });

  it("parses the keep-alive slug from post paths", () => {
    expect(parsePostKeepAliveSlug("/posts/abc")).toBe("abc");
    expect(parsePostKeepAliveSlug("/posts/abc/quotes")).toBe("abc");
    expect(parsePostKeepAliveSlug("/u/alice")).toBeUndefined();
  });

  it("restores saved overlay scroll once", () => {
    rememberPostOverlayScrollTop(420);

    expect(consumePostOverlayScrollTop()).toBe(420);
    expect(consumePostOverlayScrollTop()).toBeNull();
  });
});
