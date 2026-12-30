import { describe, expect, it, vi } from "vitest";
import {
  loadNextRankedPosts,
  withoutMissingHead
} from "@/helpers/highlightsPager";

const ids = Array.from({ length: 25 }, (_, index) => `p${index}`);
const posts = (list: string[]) => list.map((id) => ({ id }));

describe("ranked feed paging", () => {
  it("closes the head up over deleted posts and keeps the rest", () => {
    const order = withoutMissingHead(
      ids,
      posts(ids.slice(0, 10).filter((id) => id !== "p3"))
    );

    expect(order).toHaveLength(24);
    expect(order).not.toContain("p3");
  });

  it("asks for one page of what is not loaded and reports deleted posts", async () => {
    const loaded = Object.fromEntries(ids.slice(0, 10).map((id) => [id, {}]));
    const fetchPosts = vi.fn(async (page: string[]) =>
      posts(page.filter((id) => id !== "p12"))
    );
    const page = await loadNextRankedPosts(ids, loaded, fetchPosts);

    expect(fetchPosts).toHaveBeenCalledWith(ids.slice(10, 20));
    expect(page.missingIds).toEqual(["p12"]);
    expect(page.posts).toHaveLength(9);
  });

  it("asks for nothing once every post is loaded", async () => {
    const fetchPosts = vi.fn();
    const loaded = Object.fromEntries(ids.map((id) => [id, {}]));

    await loadNextRankedPosts(ids, loaded, fetchPosts);
    expect(fetchPosts).not.toHaveBeenCalled();
  });
});
