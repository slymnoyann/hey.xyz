import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  consumeEarlyHighlightsRankScan,
  isEarlyScanUsable,
  startEarlyHighlightsRankScan
} from "@/helpers/earlyHighlightsRankScan";
import { takeEarlyPostResponse } from "@/helpers/earlyPostResponses";
import { orderHighlightsRankPostIds } from "@/helpers/highlightsRankPosts";

const token = (exp: number): string =>
  `x.${Buffer.from(JSON.stringify({ exp })).toString("base64")}.x`;
const VALID_TOKEN = token(Date.now() / 1000 + 3600);
const RANK_URL = "https://rank.example/scan";

const rankPost = (id: string, upvotes: number) => ({
  __typename: "Post",
  app: { address: "0x1eFA8F82d9E919F6b6A5f1701131c9Cb1a943BAA" },
  author: { address: `0x${id}`, operations: null },
  feed: { address: "0xfeed", group: null },
  id,
  isDeleted: false,
  stats: {
    bookmarks: 0,
    collects: 0,
    comments: 0,
    quotes: 0,
    reactions: upvotes,
    reposts: 0,
    tips: 0,
    upvotes
  },
  timestamp: new Date().toISOString()
});

const RANK_ITEMS = [rankPost("a", 40), rankPost("b", 90), rankPost("c", 60)];

const visit = (options: { accessToken: string | null; rankUrl?: string }) => {
  vi.stubGlobal("localStorage", {
    getItem: () =>
      JSON.stringify({ state: { accessToken: options.accessToken } })
  });
  vi.stubGlobal("document", {
    querySelector: () =>
      options.rankUrl ? { getAttribute: () => options.rankUrl } : null
  });
  vi.stubGlobal("window", {
    addEventListener: () => undefined,
    location: { pathname: "/", search: "" },
    removeEventListener: () => undefined,
    setTimeout
  });
};

describe("the member's first screen", () => {
  const fetchMock = vi.fn();
  const lensCalls = () =>
    fetchMock.mock.calls.filter(([url]) => String(url).includes("lens"));

  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string) =>
      Response.json(
        url === RANK_URL
          ? { complete: true, fetchedAt: Date.now(), rankItems: RANK_ITEMS }
          : { data: { posts: { items: [] } } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is asked for with the session, in the ranked order", async () => {
    visit({ accessToken: VALID_TOKEN, rankUrl: RANK_URL });
    startEarlyHighlightsRankScan();
    const scan = await consumeEarlyHighlightsRankScan();
    const posts = orderHighlightsRankPostIds(scan?.rankPosts ?? []);

    expect(posts).toHaveLength(3);
    expect(lensCalls()).toHaveLength(1);
    expect(lensCalls()[0]?.[1].headers["X-Access-Token"]).toBe(VALID_TOKEN);

    // The very request Apollo makes once React runs finds the answer.
    const request = { filter: { posts }, pageSize: "TEN" };
    await expect(
      takeEarlyPostResponse("PostsHighlightsFeedLite", request, VALID_TOKEN)
    ).resolves.toEqual({ data: { posts: { items: [] } } });
  });

  it("waits for a fresh token when the stored one has run out", async () => {
    visit({ accessToken: token(1), rankUrl: RANK_URL });
    startEarlyHighlightsRankScan();
    const scan = await consumeEarlyHighlightsRankScan();

    expect(scan?.rankPosts).toHaveLength(3);
    expect(lensCalls()).toHaveLength(0);
  });

  it("is left alone for a guest", () => {
    visit({ accessToken: null, rankUrl: RANK_URL });
    startEarlyHighlightsRankScan();

    expect(consumeEarlyHighlightsRankScan()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not wait for requests the document never started", async () => {
    visit({ accessToken: VALID_TOKEN });
    startEarlyHighlightsRankScan();
    // Its own pages, at once: no 2.5 s for an event that cannot come.
    await vi.waitFor(() => expect(lensCalls().length).toBeGreaterThan(0), 500);
  });
});

describe("isEarlyScanUsable", () => {
  const scan = (ageMs: number, rankPosts = RANK_ITEMS) =>
    ({
      fetchedAt: Date.now() - ageMs,
      nextCursor: null,
      rankPosts
    }) as unknown as Parameters<typeof isEarlyScanUsable>[0];

  it("takes a scan as old as the server may send, and no older", () => {
    expect(isEarlyScanUsable(scan(119_000))).toBe(true);
    expect(isEarlyScanUsable(scan(181_000))).toBe(false);
    expect(isEarlyScanUsable(scan(0, []))).toBe(false);
    expect(isEarlyScanUsable(null)).toBe(false);
  });
});
