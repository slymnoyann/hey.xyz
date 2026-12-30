import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyHardReloadScrollReset } from "@/helpers/applyHardReloadScrollReset";
import { layoutScrollKey } from "@/helpers/navigationScrollCoordinator";
import { ScrollStateRepository } from "@/helpers/scroll/ScrollStateRepository";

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

const HOME = layoutScrollKey({ key: "default", pathname: "/" });
const PROFILE = layoutScrollKey({ key: "default", pathname: "/u/hey" });

const open = (type: string, pathname: string): void => {
  vi.stubGlobal("performance", {
    getEntriesByType: () => [{ type }]
  });
  vi.stubGlobal("window", { location: { pathname }, scrollTo: () => {} });
  applyHardReloadScrollReset();
};

describe("where a page load starts", () => {
  beforeEach(() => {
    vi.stubGlobal("sessionStorage", createStorage());
    ScrollStateRepository.write("layout", HOME, "900");
    ScrollStateRepository.write("layout", PROFILE, "300");
    ScrollStateRepository.write("layout", "abc", "50");
    ScrollStateRepository.write("feed-anchor", "window-feed:home-x", "{}");
    ScrollStateRepository.write("feed-anchor", "window-feed:group-x", "{}");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("saves the first entry of each page under its own name", () => {
    expect(HOME).not.toBe(PROFILE);
    expect(layoutScrollKey({ key: "abc", pathname: "/" })).toBe("abc");
  });

  it("is the top on a new visit, and other pages keep their place", () => {
    open("navigate", "/");

    expect(ScrollStateRepository.read("layout", HOME)).toBeNull();
    expect(ScrollStateRepository.read("layout", PROFILE)).toBe("300");
    expect(ScrollStateRepository.read("layout", "abc")).toBe("50");
    expect(ScrollStateRepository.listKeys("feed-anchor")).toEqual([
      "window-feed:group-x"
    ]);
  });

  it("is where the reader was after Back", () => {
    open("back_forward", "/");

    expect(ScrollStateRepository.read("layout", HOME)).toBe("900");
    expect(ScrollStateRepository.listKeys("feed-anchor")).toHaveLength(2);
  });

  it("is the top after a reload, which forgets every place", () => {
    open("reload", "/");

    expect(ScrollStateRepository.listKeys("layout")).toEqual([]);
    expect(ScrollStateRepository.listKeys("feed-anchor")).toEqual([]);
  });
});
