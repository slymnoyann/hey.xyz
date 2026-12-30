import { describe, expect, test } from "vitest";
import { orderRssCandidatesWithinTiers } from "../../../supabase/functions/_shared/rssCandidateOrder";

interface Candidate {
  item: {
    feedUrl: string;
    guid: string;
    publishedAt: Date;
    title: string;
  };
  windowTier: "60m" | "6h" | "24h";
}

const at = (iso: string): Date => new Date(iso);

const candidate = (
  feedUrl: string,
  publishedAt: string,
  windowTier: Candidate["windowTier"],
  guid = `${feedUrl}-${publishedAt}`
): Candidate => ({
  item: {
    feedUrl,
    guid,
    publishedAt: at(publishedAt),
    title: guid
  },
  windowTier
});

const duplicateTitles = new Set(["theblock-2026-11-13T10:50:00.000Z"]);

const firstPostable = (
  candidates: readonly Candidate[]
): Candidate | undefined =>
  candidates.find((entry) => !duplicateTitles.has(entry.item.title));

describe("orderRssCandidatesWithinTiers", () => {
  test("keeps 60m ahead of 6h and 6h ahead of 24h", () => {
    const ordered = orderRssCandidatesWithinTiers(
      [
        candidate("fast", "2026-11-13T10:40:00.000Z", "60m"),
        candidate("quiet", "2026-11-13T08:00:00.000Z", "6h"),
        candidate("stale", "2026-11-12T12:00:00.000Z", "24h")
      ],
      new Map([
        ["quiet", at("2026-11-01T00:00:00.000Z").getTime()],
        ["fast", at("2026-11-13T10:00:00.000Z").getTime()]
      ])
    );

    expect(ordered.map((entry) => entry.windowTier)).toEqual([
      "60m",
      "6h",
      "24h"
    ]);
  });

  test("puts the least recently posted feed first inside a tier", () => {
    const ordered = orderRssCandidatesWithinTiers(
      [
        candidate("newsbtc", "2026-11-13T10:55:00.000Z", "60m"),
        candidate("theblock", "2026-11-13T10:20:00.000Z", "60m"),
        candidate("coindesk", "2026-11-13T10:50:00.000Z", "60m")
      ],
      new Map([
        ["newsbtc", at("2026-11-13T10:30:00.000Z").getTime()],
        ["coindesk", at("2026-11-13T08:00:00.000Z").getTime()]
      ])
    );

    expect(ordered.map((entry) => entry.item.feedUrl)).toEqual([
      "theblock",
      "coindesk",
      "newsbtc"
    ]);
  });

  test("keeps one feed's items newest first", () => {
    const ordered = orderRssCandidatesWithinTiers(
      [
        candidate("newsbtc", "2026-11-13T10:20:00.000Z", "60m", "older"),
        candidate("newsbtc", "2026-11-13T10:55:00.000Z", "60m", "newer"),
        candidate("theblock", "2026-11-13T10:10:00.000Z", "60m")
      ],
      new Map([["newsbtc", at("2026-11-13T09:00:00.000Z").getTime()]])
    );

    expect(ordered.map((entry) => entry.item.guid)).toEqual([
      "theblock-2026-11-13T10:10:00.000Z",
      "newer",
      "older"
    ]);
  });

  test("a sequential scan skips a duplicate at the front", () => {
    const ordered = orderRssCandidatesWithinTiers(
      [
        candidate("theblock", "2026-11-13T10:50:00.000Z", "60m"),
        candidate("coindesk", "2026-11-13T10:40:00.000Z", "60m"),
        candidate("quiet", "2026-11-13T06:00:00.000Z", "6h")
      ],
      new Map([
        ["coindesk", at("2026-11-13T09:00:00.000Z").getTime()],
        ["theblock", at("2026-11-12T09:00:00.000Z").getTime()]
      ])
    );

    expect(ordered[0]?.item.feedUrl).toBe("theblock");
    expect(firstPostable(ordered)?.item.feedUrl).toBe("coindesk");
    expect(ordered.at(-1)?.windowTier).toBe("6h");
  });
});
