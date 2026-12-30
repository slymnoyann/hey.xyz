import { describe, expect, test } from "vitest";
import {
  acceptServerDiscoverRank,
  SERVER_DISCOVER_RANK_MAX_AGE_MS
} from "@/helpers/serverDiscoverRank";

const NOW = Date.parse("2026-11-21T12:00:00Z");
const CUTOFF = NOW - 48 * 3_600_000;
const row = (id: string, hoursAgo: number) => ({
  __typename: "Post",
  id,
  timestamp: new Date(NOW - hoursAgo * 3_600_000).toISOString()
});
const scan = (overrides = {}) => ({
  complete: true,
  fetchedAt: NOW - 10_000,
  nextCursor: null,
  rankItems: [row("a", 1), row("b", 47), row("c", 49), row("a", 1)],
  ...overrides
});

describe("acceptServerDiscoverRank", () => {
  test("keeps the rows inside the reader's own window, once each", () => {
    const accepted = acceptServerDiscoverRank(scan(), CUTOFF, NOW);

    expect(accepted?.posts.map((post) => post.id)).toEqual(["a", "b"]);
    expect(accepted?.nextCursor).toBeNull();
  });

  test("anything doubtful sends the client back to its own scan", () => {
    expect(acceptServerDiscoverRank(null, CUTOFF, NOW)).toBeNull();
    expect(
      acceptServerDiscoverRank(scan({ complete: false }), CUTOFF, NOW)
    ).toBeNull();
    expect(
      acceptServerDiscoverRank(
        scan({ fetchedAt: NOW - SERVER_DISCOVER_RANK_MAX_AGE_MS - 1 }),
        CUTOFF,
        NOW
      )
    ).toBeNull();
    expect(
      acceptServerDiscoverRank(scan({ rankItems: "nope" }), CUTOFF, NOW)
    ).toBeNull();
    expect(
      acceptServerDiscoverRank(scan({ rankItems: [row("c", 49)] }), CUTOFF, NOW)
    ).toBeNull();
  });
});
