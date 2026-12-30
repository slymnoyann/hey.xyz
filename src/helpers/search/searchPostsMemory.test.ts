import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearSearchPostsMemory,
  readSearchPostsMemory,
  rememberSearchPosts
} from "./searchPostsMemory";

const page = (id: string) => ({ posts: { items: [{ id }] } });

describe("searchPostsMemory", () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        removeItem: (key: string) => {
          store.delete(key);
        },
        setItem: (key: string, value: string) => {
          store.set(key, value);
        }
      }
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns a remembered page for the same account and query", () => {
    rememberSearchPosts("0xAbC", "Bitcoin", page("1"), 1000);

    expect(readSearchPostsMemory("0xabc", " bitcoin ", 2000)).toEqual(
      page("1")
    );
    expect(readSearchPostsMemory("0xdef", "bitcoin", 2000)).toBeNull();
    expect(readSearchPostsMemory("0xabc", "lens", 2000)).toBeNull();
  });

  it("forgets pages after 30 minutes", () => {
    rememberSearchPosts("0xabc", "lens", page("1"), 0);

    expect(readSearchPostsMemory("0xabc", "lens", 29 * 60_000)).not.toBeNull();
    expect(readSearchPostsMemory("0xabc", "lens", 31 * 60_000)).toBeNull();
  });

  it("keeps the six most recent searches and replaces repeats", () => {
    for (let index = 0; index < 8; index += 1) {
      rememberSearchPosts("0xabc", `q${index}`, page(String(index)), index);
    }
    rememberSearchPosts("0xabc", "q7", page("new"), 10);

    expect(readSearchPostsMemory("0xabc", "q7", 11)).toEqual(page("new"));
    expect(readSearchPostsMemory("0xabc", "q2", 11)).not.toBeNull();
    expect(readSearchPostsMemory("0xabc", "q1", 11)).toBeNull();
  });

  it("clears everything when the session ends", () => {
    rememberSearchPosts("0xabc", "lens", page("1"), 0);
    clearSearchPostsMemory();

    expect(readSearchPostsMemory("0xabc", "lens", 1)).toBeNull();
  });
});
