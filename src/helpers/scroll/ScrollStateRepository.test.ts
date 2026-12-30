import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  isFeedAnchorExpired,
  ScrollStateRepository
} from "@/helpers/scroll/ScrollStateRepository";

const createStorage = (): Storage => {
  const entries = new Map<string, string>();

  return {
    clear: () => entries.clear(),
    getItem: (key) => entries.get(key) ?? null,
    key: (index) => [...entries.keys()][index] ?? null,
    get length() {
      return entries.size;
    },
    removeItem: (key) => void entries.delete(key),
    setItem: (key, value) => void entries.set(key, value)
  };
};

describe("ScrollStateRepository", () => {
  beforeEach(() => {
    vi.stubGlobal("sessionStorage", createStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("keeps the two kinds of position apart", () => {
    ScrollStateRepository.write("layout", "a", "120");
    ScrollStateRepository.write("feed-anchor", "a", "{}");

    expect(ScrollStateRepository.read("layout", "a")).toBe("120");
    expect(ScrollStateRepository.listKeys("feed-anchor")).toEqual(["a"]);

    ScrollStateRepository.remove("layout", "a");
    expect(ScrollStateRepository.read("layout", "a")).toBeNull();
    expect(ScrollStateRepository.read("feed-anchor", "a")).toBe("{}");
  });

  it("drops the oldest anchors over the limit, never the new one", () => {
    for (let index = 0; index < 20; index++) {
      ScrollStateRepository.write(
        "feed-anchor",
        `feed-${index}`,
        JSON.stringify({ capturedAt: 1000 + index })
      );
    }

    ScrollStateRepository.write(
      "feed-anchor",
      "new",
      JSON.stringify({ capturedAt: 1 })
    );

    const keys = ScrollStateRepository.listKeys("feed-anchor");
    expect(keys).toHaveLength(20);
    expect(keys).toContain("new");
    expect(keys).not.toContain("feed-0");
  });

  it("clears positions without touching other session data", () => {
    sessionStorage.setItem("hey:other", "1");
    ScrollStateRepository.write("layout", "a", "120");
    ScrollStateRepository.clear();

    expect(ScrollStateRepository.listKeys("layout")).toEqual([]);
    expect(sessionStorage.getItem("hey:other")).toBe("1");
  });

  it("stays quiet when storage is blocked", () => {
    vi.stubGlobal("sessionStorage", undefined);
    expect(() => ScrollStateRepository.write("layout", "a", "1")).not.toThrow();
    expect(ScrollStateRepository.read("layout", "a")).toBeNull();
  });
});

describe("isFeedAnchorExpired", () => {
  it("expires after half an hour", () => {
    expect(isFeedAnchorExpired(Date.now() - 60_000)).toBe(false);
    expect(isFeedAnchorExpired(Date.now() - 31 * 60_000)).toBe(true);
    expect(isFeedAnchorExpired(undefined)).toBe(false);
  });
});
