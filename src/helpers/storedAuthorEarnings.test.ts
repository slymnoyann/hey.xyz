import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  preferChainEarnings,
  readStoredAuthorEarnings,
  resetStoredAuthorEarningsForTests
} from "./storedAuthorEarnings";

vi.mock("@/helpers/supabase/getSupabaseConfig", () => ({
  getSupabaseConfig: () => ({ anonKey: "key", url: "https://db.test" })
}));

const FEED = "0xAAaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const KEY = {
  feedAddress: FEED,
  payoutAuthor: "0xBBbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
  postId: 7n,
  threadRootPostId: 5n
} as const;
const row = (
  kind: string,
  post_id: string,
  author_wei: string,
  feed = FEED
) => ({
  author_wei,
  feed_address: feed.toLowerCase(),
  kind,
  post_id
});

beforeEach(resetStoredAuthorEarningsForTests);
afterEach(() => vi.unstubAllGlobals());

describe("readStoredAuthorEarnings", () => {
  it("adds hub shares of the post and rule shares of its thread", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json([
          row("hub", "7", "30"),
          row("rule", "5", "12"),
          row("rule", "7", "1000"),
          row("hub", "7", "1000", "0xother")
        ])
      )
    );

    expect(await readStoredAuthorEarnings(KEY)).toEqual({
      actionHubWei: 30n,
      postRuleWei: 12n,
      totalWei: 42n
    });
  });

  it("leaves it to the chain right after a payment", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    preferChainEarnings();

    expect(await readStoredAuthorEarnings(KEY)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("stops asking once the function is known to be missing", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 404 }));
    vi.stubGlobal("fetch", fetchMock);

    expect(await readStoredAuthorEarnings(KEY)).toBeNull();
    expect(await readStoredAuthorEarnings(KEY)).toBeNull();
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
