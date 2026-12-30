import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchLensIndexerLagMs,
  isLensIndexerLagging,
  LENS_INDEXER_LAGGING_MS,
  newestIndexedTimestampMs,
  resetLensIndexerLagCacheForTests
} from "./lensIndexerLag";

describe("lensIndexerLag", () => {
  it("takes the newest timestamp across posts and reposts", () => {
    expect(
      newestIndexedTimestampMs({
        data: {
          posts: {
            items: [
              { timestamp: "2026-11-22T15:40:00+00:00" },
              { timestamp: "2026-11-22T15:49:17+00:00" },
              null,
              {}
            ]
          }
        }
      })
    ).toBe(Date.parse("2026-11-22T15:49:17Z"));
  });

  it("returns null for an unreadable payload", () => {
    expect(newestIndexedTimestampMs(null)).toBeNull();
    expect(newestIndexedTimestampMs({ data: {} })).toBeNull();
  });

  it("calls a stalled indexer lagging and an unknown lag not", () => {
    expect(isLensIndexerLagging(LENS_INDEXER_LAGGING_MS)).toBe(true);
    expect(isLensIndexerLagging(LENS_INDEXER_LAGGING_MS - 1)).toBe(false);
    expect(isLensIndexerLagging(null)).toBe(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetLensIndexerLagCacheForTests();
  });

  it("measures the lag once and serves it from cache for a minute", async () => {
    const fetchMock = vi.fn(async () => ({
      json: async () => ({
        data: { posts: { items: [{ timestamp: "2026-11-22T15:49:17Z" }] } }
      }),
      ok: true
    }));
    vi.stubGlobal("fetch", fetchMock);
    const now = () => Date.parse("2026-11-22T18:15:17Z");

    expect(await fetchLensIndexerLagMs(now)).toBe(146 * 60_000);
    expect(await fetchLensIndexerLagMs(now)).toBe(146 * 60_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("returns null when the request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("offline");
      })
    );

    expect(await fetchLensIndexerLagMs()).toBeNull();
  });
});
