import { describe, expect, test } from "vitest";
import { CONTRACTS } from "../../../src/data/contracts";
import {
  HIGHLIGHTS_RANK_PAGE_BATCH_COUNT,
  HIGHLIGHTS_WINDOW_MS
} from "../../../src/data/highlightsFeed";
import { FEED_BOOTSTRAP_RANK_QUERY } from "../../../src/helpers/feedBootstrapQueries";
import {
  DISCOVER_RANK_PAGE_COUNT,
  DISCOVER_RANK_REQUEST,
  DISCOVER_WINDOW_MARGIN_MS,
  DISCOVER_WINDOW_MS,
  HEY_APP_ADDRESS,
  scanDiscoverRank
} from "./discoverRank";
import { DISCOVER_RANK_QUERY } from "./discoverRankQuery";

describe("server rank scan contract", () => {
  test("asks Lens exactly what the client asks", () => {
    expect(DISCOVER_RANK_QUERY).toBe(FEED_BOOTSTRAP_RANK_QUERY);
    expect(HEY_APP_ADDRESS).toBe(CONTRACTS.app);
    expect(DISCOVER_WINDOW_MS).toBe(HIGHLIGHTS_WINDOW_MS);
    expect(DISCOVER_RANK_PAGE_COUNT).toBe(HIGHLIGHTS_RANK_PAGE_BATCH_COUNT);
    expect(DISCOVER_RANK_REQUEST).toEqual({
      filter: { apps: [CONTRACTS.app], postTypes: ["ROOT", "QUOTE"] },
      pageSize: "FIFTY"
    });
  });
});

const NOW = Date.parse("2026-11-21T12:00:00Z");
const hoursAgo = (hours: number) =>
  new Date(NOW - hours * 3_600_000).toISOString();
const post = (id: string, hours: number) => ({
  __typename: "Post",
  id,
  timestamp: hoursAgo(hours)
});

const pages = (...list: Array<{ items: unknown[]; next: string | null }>) => {
  const seen: unknown[] = [];
  const postPage = async (variables: Record<string, unknown>) => {
    seen.push(variables);
    const page = list[seen.length - 1];
    return page
      ? {
          data: { posts: { items: page.items, pageInfo: { next: page.next } } }
        }
      : null;
  };

  return { postPage, seen };
};

describe("scanDiscoverRank", () => {
  test("follows the cursor until a page reaches past the window", async () => {
    const { postPage, seen } = pages(
      { items: [post("a", 1), post("b", 10)], next: "c1" },
      { items: [post("c", 30), post("d", 73)], next: "c2" },
      { items: [post("e", 84)], next: "c3" }
    );
    const scan = await scanDiscoverRank(postPage, NOW);

    expect(scan.complete).toBe(true);
    expect(seen).toHaveLength(2);
    expect((seen[1] as { request: { cursor: string } }).request.cursor).toBe(
      "c1"
    );
    // The page that crossed the window is kept whole; the client filters.
    expect(scan.rankItems.map((item) => (item as { id: string }).id)).toEqual([
      "a",
      "b",
      "c",
      "d"
    ]);
  });

  test("scans a margin past the window, so the client cutoff is always covered", async () => {
    const justPastWindow = DISCOVER_WINDOW_MS / 3_600_000 + 0.05;
    const { postPage, seen } = pages(
      { items: [post("a", justPastWindow)], next: "c1" },
      { items: [post("b", 80)], next: null }
    );

    expect(DISCOVER_WINDOW_MARGIN_MS).toBeGreaterThan(0.05 * 3_600_000);
    await scanDiscoverRank(postPage, NOW);
    expect(seen).toHaveLength(2);
  });

  test("stops at the page cap like the client", async () => {
    const { postPage, seen } = pages(
      ...Array.from({ length: 12 }, (_, i) => ({
        items: [post(`p${i}`, 1)],
        next: `c${i}`
      }))
    );
    const scan = await scanDiscoverRank(postPage, NOW);

    expect(seen).toHaveLength(DISCOVER_RANK_PAGE_COUNT);
    expect(scan.complete).toBe(true);
  });

  test("a failed page marks the scan incomplete", async () => {
    const { postPage } = pages({ items: [post("a", 1)], next: "c1" });
    const scan = await scanDiscoverRank(postPage, NOW);

    expect(scan.complete).toBe(false);
  });
});
