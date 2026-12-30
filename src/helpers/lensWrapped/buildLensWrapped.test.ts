import { describe, expect, it } from "vitest";
import {
  applyLensFeedTotals,
  buildWrappedPeriod,
  extractWrappedWords,
  type LensWrappedItem,
  summarizeLensWrappedScan
} from "@/helpers/lensWrapped/buildLensWrapped";
import {
  buildLensWrappedCardData,
  buildLensWrappedPostText
} from "@/helpers/lensWrapped/lensWrappedCardData";

const at = (year: number, month: number, day: number, hour = 12) =>
  new Date(year, month, day, hour).getTime();

const BASE = { address: "0xbase", name: "Base" };

const item = (
  timestampMs: number,
  overrides: Partial<LensWrappedItem> = {}
): LensWrappedItem => ({
  app: "Hey",
  community: null,
  content: null,
  kind: "post",
  likedBy: [],
  replyTo: null,
  timestampMs,
  tips: 0,
  upvotes: 0,
  ...overrides
});

describe("extractWrappedWords", () => {
  it("drops links, mentions, stopwords and short words", () => {
    expect([
      ...extractWrappedWords(
        "gm @lens/stani check https://hey.xyz/posts/abc the Lens ecosystem is so good"
      )
    ]).toEqual(["check", "lens", "ecosystem", "good"]);
  });

  it("keeps Turkish letters and counts a word once per item", () => {
    expect([...extractWrappedWords("Güzel güzel bir gün ve çiçek")]).toEqual([
      "güzel",
      "gün",
      "çiçek"
    ]);
  });
});

describe("buildWrappedPeriod", () => {
  it("counts kinds, Lens actions, streaks and patterns", () => {
    const period = buildWrappedPeriod([
      item(at(2026, 2, 2), {
        community: BASE,
        content: "building lens",
        likedBy: ["yoginth", "stani"],
        upvotes: 4
      }),
      item(at(2026, 2, 3), {
        content: "lens again",
        kind: "comment",
        replyTo: "stani"
      }),
      item(at(2026, 2, 4), {
        app: "Orb",
        kind: "comment",
        replyTo: "stani",
        tips: 3
      }),
      item(at(2026, 2, 9), {
        community: BASE,
        content: "hello",
        likedBy: ["yoginth"]
      }),
      item(at(2026, 2, 16), { kind: "quote", upvotes: 1 }),
      // Likes on a repost belong to someone else's post.
      item(at(2026, 4, 1), {
        kind: "repost",
        likedBy: ["stani", "stani"],
        upvotes: 99
      })
    ]);

    expect(period).toMatchObject({
      activeDays: 5,
      bestFriend: "stani",
      // 2, 9 and 16 March 2026 are Mondays.
      busiestWeekday: 0,
      comments: 2,
      communities: 1,
      likes: 5,
      longestStreak: 3,
      posts: 3,
      reposts: 1,
      tips: 3,
      topApp: "Hey",
      topCommunity: "Base",
      topSupporter: "yoginth",
      topWord: "lens"
    });
  });

  it("needs two replies before naming a best friend", () => {
    const period = buildWrappedPeriod([
      item(at(2026, 0, 1), { kind: "comment", replyTo: "stani" })
    ]);

    expect(period.bestFriend).toBeNull();
    expect(period.topSupporter).toBeNull();
    expect(period.busiestWeekday).toBeNull();
    expect(period.topWord).toBeNull();
  });
});

describe("summarizeLensWrappedScan + applyLensFeedTotals", () => {
  it("splits the year from all time; Lens totals only raise counts", () => {
    const scanned = summarizeLensWrappedScan(
      [
        item(at(2026, 5, 1), { upvotes: 3 }),
        item(at(2025, 5, 1), { upvotes: 5 }),
        item(at(2024, 5, 1), { kind: "comment" })
      ],
      2026
    );
    const report = applyLensFeedTotals(scanned, {
      comments: 0,
      posts: 100,
      reposts: 10
    });

    expect(report.year.posts).toBe(1);
    expect(report.year.likes).toBe(3);
    expect(report.allTime.posts).toBe(90);
    expect(report.allTime.comments).toBe(1);
    expect(report.allTime.reposts).toBe(10);
    expect(report.allTime.likes).toBe(8);
  });
});

describe("buildLensWrappedCardData", () => {
  const report = summarizeLensWrappedScan(
    [item(at(2026, 5, 1), { community: BASE, upvotes: 12_345 })],
    2026
  );
  const card = buildLensWrappedCardData({
    avatarUrl: null,
    badgeUrl: "/premium/pro.png",
    createdAt: "2022-10-26T18:51:55+00:00",
    followers: 1200,
    handle: "frances",
    isPartial: true,
    name: "Frances",
    report,
    shareLabel: "hey.xyz/lens-wrapped",
    year: 2026
  });
  const [yearSection, allTime] = card.sections;
  const tileValue = (tiles: typeof yearSection.tiles, label: string) =>
    tiles.find((tile) => tile.label === label)?.value;

  it("prints twelve tiles per section, Lens-only ones included, no views", () => {
    const labels = [...yearSection.tiles, ...allTime.tiles].map(
      (tile) => tile.label
    );

    expect(yearSection.title).toBe("2026");
    expect(allTime.title).toBe("All time");
    expect(yearSection.tiles).toHaveLength(12);
    expect(allTime.tiles).toHaveLength(12);
    expect(labels).toEqual(
      expect.arrayContaining([
        "Top supporter",
        "Tips",
        "Top group",
        "Best friend",
        "Top app"
      ])
    );
    expect(labels.some((label) => /view|collect/i.test(label))).toBe(false);
  });

  it("formats counts and marks partial all-time likes", () => {
    expect(tileValue(yearSection.tiles, "Likes")).toBe("12.3K");
    expect(tileValue(allTime.tiles, "Likes")).toBe("~12.3K");
    expect(tileValue(allTime.tiles, "On Lens since")).toBe("Oct 2022");
    expect(tileValue(yearSection.tiles, "Top group")).toBe("Base");
    expect(card.badgeUrl).toBe("/premium/pro.png");
  });

  it("tags no one on the sharer's own card", () => {
    const text = buildLensWrappedPostText(
      card,
      "https://hey.xyz/lens-wrapped",
      { isOwn: true, platform: "hey" }
    );

    expect(text).toMatch(/Get yours: https:\/\/hey\.xyz\/lens-wrapped$/);

    expect(text).toContain("Home group: Base");
    expect(text).not.toMatch(/@\w/);
  });

  it("names and tags the owner of someone else's card", () => {
    const url = "https://hey.xyz/lens-wrapped";
    const headline = (overrides: Partial<typeof card>, platform: "hey" | "x") =>
      buildLensWrappedPostText({ ...card, ...overrides }, url, {
        isOwn: false,
        platform
      }).split("\n")[0];
    const other = buildLensWrappedPostText(card, url, {
      isOwn: false,
      platform: "hey"
    });

    expect(headline({ name: "frances.ether" }, "hey")).toBe(
      "frances.ether's ( @frances ) 2026 on Lens, wrapped 🌿"
    );
    // X has its own @accounts: the Lens handle must not tag one of them.
    expect(headline({ name: "frances.ether" }, "x")).toBe(
      "frances.ether's ( lens/frances ) 2026 on Lens, wrapped 🌿"
    );
    expect(headline({}, "hey")).toBe(
      "Frances's ( @frances ) 2026 on Lens, wrapped 🌿"
    );
    expect(headline({ handle: null }, "hey")).toBe(
      "Frances's 2026 on Lens, wrapped 🌿"
    );
    expect(other).not.toMatch(/\bMy\b/);
    expect(other).toMatch(/Get yours: https:\/\/hey\.xyz\/lens-wrapped$/);
  });
});
