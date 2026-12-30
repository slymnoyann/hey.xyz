import { describe, expect, it } from "vitest";
import { ACCOUNT_ANALYTICS_RANGES } from "@/data/postAnalytics";
import {
  buildAnalyticsShareCardData,
  buildAnalyticsSharePostText,
  getAnalyticsShareFilename
} from "@/helpers/analytics/analyticsShare";

const BASE_METRICS = {
  badgeUrl: "/premium/gold.png",
  change: 0.28,
  dailyAverage: 1820,
  date: new Date("2026-12-07T12:00:00.000Z"),
  engagementRate: 0.034,
  engagements: 420,
  lifetimeTotal: 95_000,
  publishedCount: 12,
  rangeTotal: 12_740,
  username: "hey"
} as const;

describe("analyticsShare", () => {
  it("generates distinct range-specific post text, card eyebrow, and filename for all 5 ranges", () => {
    const texts = new Set<string>();
    const eyebrows = new Set<string>();
    const filenames = new Set<string>();

    for (const { key } of ACCOUNT_ANALYTICS_RANGES) {
      const text = buildAnalyticsSharePostText({
        ...BASE_METRICS,
        rangeKey: key
      });
      const card = buildAnalyticsShareCardData({
        ...BASE_METRICS,
        rangeKey: key
      });
      const filename = getAnalyticsShareFilename(key);

      texts.add(text);
      eyebrows.add(card.eyebrow);
      filenames.add(filename);

      expect(text).toContain("12.7K views (+28% vs previous period)");
      expect(text).toContain("420 engagements");
      expect(text).toContain("12 posts");
      expect(text).toContain("3.4% engagement rate");
      expect(text).toContain("/u/hey");
      expect(card.handle).toBe("@hey");
      expect(card.badgeUrl).toBe("/premium/gold.png");
      expect(card.headline).toBe("12.7K");
      expect(card.headlineTone).toBe("positive");
      expect(card.tiles).toEqual([
        { label: "Posts", value: "12" },
        { label: "Engagements", value: "420" },
        { label: "Eng. rate", tone: "positive", value: "3.4%" }
      ]);
      expect(filename).toBe(`hey-analytics-${key}.png`);
    }

    expect(texts.size).toBe(5);
    expect(eyebrows.size).toBe(5);
    expect(filenames.size).toBe(5);
  });

  it("handles missing change and engagementRate cleanly without awkward zeros", () => {
    const text = buildAnalyticsSharePostText({
      ...BASE_METRICS,
      change: null,
      engagementRate: null,
      engagements: 0,
      publishedCount: 1,
      rangeKey: "1y",
      rangeTotal: 1,
      username: null
    });
    const card = buildAnalyticsShareCardData({
      ...BASE_METRICS,
      change: -0.15,
      dailyAverage: 4.4,
      engagementRate: null,
      lifetimeTotal: 500,
      rangeKey: "4w",
      rangeTotal: 120,
      username: null
    });

    expect(text).toContain("My year on Hey: 1 view, 1 post.");
    expect(text).not.toContain("engagement rate");
    expect(text).toContain("/analytics");
    expect(card.headlineTone).toBe("negative");
    expect(card.handle).toBeNull();
    expect(card.tiles[2]).toEqual({ label: "Daily avg", value: "4.4" });
  });
});
