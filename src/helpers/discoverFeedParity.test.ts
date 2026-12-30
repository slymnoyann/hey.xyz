import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { HEY_APP } from "@/data/constants";
import {
  type HighlightsRankPost,
  orderHighlightsRankPostIds
} from "@/helpers/highlightsRankPosts";

const hasPhp = (() => {
  try {
    execFileSync("php", ["-v"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

const NOW_MS = Math.floor(Date.now() / 1000) * 1000;
const CUTOFF_MS = NOW_MS - 72 * 60 * 60 * 1000;

/** Deterministic spread: ties, repeat authors, other apps, old and weak rows. */
const rows = Array.from({ length: 120 }, (_, index) => ({
  __typename: "Post",
  app: { address: index % 11 === 0 ? "0xother" : HEY_APP },
  author: { address: index % 7 === 0 ? "" : `0xAuthor${index % 9}` },
  feed: null,
  id: `post-${index}`,
  isDeleted: index % 17 === 0,
  stats: {
    bookmarks: (index * 3) % 4,
    comments: (index * 5) % 6,
    downvotes: index % 3,
    quotes: index % 4,
    reposts: (index * 7) % 5,
    tips: index % 2,
    upvotes: (index * 13) % 20
  },
  timestamp: new Date(NOW_MS - ((index * 37) % 60) * 3_600_000).toISOString()
}));

describe.runIf(hasPhp)("server Discover ranking", () => {
  it("orders posts exactly like the browser", () => {
    const script = [
      `require ${JSON.stringify(resolve("public/og/discoverFeed.inc.php"))};`,
      "$rows = json_decode(stream_get_contents(STDIN), true);",
      `echo json_encode(heyDiscoverOrderIds($rows, ${CUTOFF_MS / 1000}));`
    ].join("\n");
    const output = execFileSync("php", ["-r", script], {
      input: JSON.stringify(rows)
    });
    const expected = orderHighlightsRankPostIds(
      rows as unknown as HighlightsRankPost[],
      { cutoffMs: CUTOFF_MS }
    );

    expect(expected.length).toBeGreaterThan(20);
    expect(JSON.parse(String(output))).toEqual(expected);
  });
});
