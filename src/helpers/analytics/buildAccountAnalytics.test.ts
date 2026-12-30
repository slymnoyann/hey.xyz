import { describe, expect, it } from "vitest";
import {
  buildAccountAnalytics,
  sortAnalyticsPosts
} from "@/helpers/analytics/buildAccountAnalytics";
import {
  bucketChartPoints,
  niceChartMax
} from "@/helpers/analytics/chartScale";

const dayKeys = ["2026-03-03", "2026-03-04"];
const window = {
  dayKeys,
  end: new Date("2026-03-04T00:00:00Z"),
  since: dayKeys[0],
  start: new Date("2026-03-03T00:00:00Z")
};

const build = (dataStart: string | null) =>
  buildAccountAnalytics({
    dataStart,
    posts: [
      {
        format: "text",
        id: "old",
        stats: { upvotes: 5 },
        timestampMs: Date.parse("2026-01-01T10:00:00Z")
      },
      {
        format: "image",
        id: "new",
        stats: { comments: 1, upvotes: 4 },
        timestampMs: Date.parse("2026-03-03T10:00:00Z")
      },
      { format: "text", id: "quiet", timestampMs: Date.parse("2026-01-02") }
    ],
    previousSince: "2026-03-01",
    series: [
      { dayKey: "2026-03-01", viewCount: 20 },
      { dayKey: "2026-03-03", viewCount: 10 },
      { dayKey: "2026-03-04", viewCount: 50 }
    ],
    totals: [
      { lifetimeCount: 100, postId: "old", rangeCount: 40 },
      { lifetimeCount: 20, postId: "new", rangeCount: 20 }
    ],
    window
  });

describe("buildAccountAnalytics", () => {
  it("counts views on posts published before the range", () => {
    const report = build("2026-01-01");

    expect(report.rangeTotal).toBe(60);
    expect(report.lifetimeTotal).toBe(120);
    expect(report.publishedCount).toBe(1);
    expect(report.posts.map((post) => post.id)).toEqual(["old", "new"]);
  });

  it("compares with the period before only when that period was counted", () => {
    expect(build("2026-01-01").change).toBe(2);
    expect(build("2026-03-02").change).toBeNull();
  });

  it("reports engagement of the posts published in the range", () => {
    const report = build("2026-01-01");

    expect(report.engagements).toBe(5);
    expect(report.engagementCounts.upvotes).toBe(4);
    expect(report.engagementRate).toBe(0.25);
    expect(report.averageViewsPerPost).toBe(20);
    expect(report.peakDay?.dayKey).toBe("2026-03-04");
  });

  it("leaves days before counting began out of the average", () => {
    expect(build("2026-03-04").dailyAverage).toBe(50);
    expect(build(null).isRangeBeforeDataStart).toBe(true);
  });

  it("sorts by the chosen measure", () => {
    const { posts } = build("2026-01-01");
    const ids = (sort: Parameters<typeof sortAnalyticsPosts>[1]) =>
      sortAnalyticsPosts(posts, sort).map((post) => post.id);

    expect(ids("views")).toEqual(["old", "new"]);
    expect(ids("rate")).toEqual(["new", "old"]);
  });
});

describe("chart scale", () => {
  it("picks a round, even maximum", () => {
    expect(niceChartMax(0)).toBe(2);
    expect(niceChartMax(37)).toBe(40);
    expect(niceChartMax(1210)).toBe(1600);
    expect(niceChartMax(5) % 2).toBe(0);
  });

  it("draws weeks for long ranges without losing a view", () => {
    const points = Array.from({ length: 365 }, (_, index) => ({
      dayKey: new Date(Date.UTC(2026, 0, 1 + index)).toISOString().slice(0, 10),
      hasData: true,
      viewCount: 1
    }));
    const bars = bucketChartPoints(points);

    expect(bars).toHaveLength(53);
    expect(bars.reduce((total, bar) => total + bar.viewCount, 0)).toBe(365);
  });
});
