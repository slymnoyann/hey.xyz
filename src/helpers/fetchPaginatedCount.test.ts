import { describe, expect, it } from "vitest";
import { fetchPaginatedCount } from "@/helpers/fetchPaginatedCount";

describe("fetchPaginatedCount", () => {
  it("returns exact count when pagination completes within maxPages", async () => {
    const pages = [
      { items: [1, 2], next: "cursor-1" },
      { items: [3], next: null }
    ];

    let pageIndex = 0;

    const result = await fetchPaginatedCount({
      fetchPage: async () => {
        const page = pages[pageIndex];
        pageIndex += 1;
        return page;
      },
      maxPages: 5
    });

    expect(result).toEqual({ count: 3, isCapped: false });
  });

  it("returns capped result when maxPages is reached with more pages", async () => {
    const result = await fetchPaginatedCount({
      fetchPage: async () => ({
        items: [1, 2],
        next: "always-more"
      }),
      maxPages: 2
    });

    expect(result).toEqual({ count: 4, isCapped: true });
  });
});
