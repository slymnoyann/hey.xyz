import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isRouteDataWarm,
  resetRouteDataCache,
  withRouteDataCache
} from "@/helpers/navigation/routeDataCache";

describe("withRouteDataCache", () => {
  afterEach(() => {
    resetRouteDataCache();
    vi.useRealTimers();
  });

  it("shares one promise between the warmer and the page read", async () => {
    const task = vi.fn(async () => "rows");

    const [warmed, pageRead] = await Promise.all([
      withRouteDataCache("leaderboard:0:20", task),
      withRouteDataCache("leaderboard:0:20", task)
    ]);

    expect(task).toHaveBeenCalledTimes(1);
    expect(warmed).toBe("rows");
    expect(pageRead).toBe("rows");
    expect(isRouteDataWarm("leaderboard:0:20")).toBe(true);
  });

  it("keeps unrelated keys apart", async () => {
    const task = vi.fn(async (value: string) => value);

    await withRouteDataCache("leaderboard:0:20", () => task("first"));
    await withRouteDataCache("leaderboard:20:20", () => task("second"));

    expect(task).toHaveBeenCalledTimes(2);
  });

  it("re-reads once the freshness window has passed", async () => {
    vi.useFakeTimers();
    const task = vi.fn(async () => "rows");

    await withRouteDataCache("leaderboard:0:20", task, 5000);
    vi.advanceTimersByTime(5001);
    await withRouteDataCache("leaderboard:0:20", task, 5000);

    expect(task).toHaveBeenCalledTimes(2);
  });

  it("drops a failed warm so the page can retry", async () => {
    const failing = vi.fn(async () => {
      throw new Error("network");
    });

    await expect(withRouteDataCache("stats", failing)).rejects.toThrow(
      "network"
    );
    expect(isRouteDataWarm("stats")).toBe(false);

    await expect(withRouteDataCache("stats", async () => "ok")).resolves.toBe(
      "ok"
    );
  });
});
