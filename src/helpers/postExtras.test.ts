import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { queuePostViewCounts } from "@/hooks/usePostViewCount";
import { postViewCountStore } from "@/store/non-persisted/post/usePostViewCountStore";
import {
  requestTranslationsWithViews,
  resetPostExtrasForTests
} from "./postExtras";

vi.mock("@/helpers/supabase/getSupabaseConfig", () => ({
  getRecordPostViewsFunctionUrl: () => null,
  getSupabaseConfig: () => ({ anonKey: "key", url: "https://db.test" })
}));

const signal = new AbortController().signal;
const calls = (fetchMock: ReturnType<typeof vi.fn>): string[] =>
  fetchMock.mock.calls.map(([url]) => String(url).split("/v1/")[1] ?? "");

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", globalThis);
  resetPostExtrasForTests();
});

afterEach(async () => {
  await vi.runAllTimersAsync();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("requestTranslationsWithViews", () => {
  it("carries the waiting view counts along", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({
        translations: [{ content_hash: "h" }],
        views: [{ post_id: "1", view_count: 9 }]
      })
    );
    vi.stubGlobal("fetch", fetchMock);
    queuePostViewCounts(["1", "2"]);

    expect(await requestTranslationsWithViews(["h"], "en", signal)).toEqual([
      { content_hash: "h" }
    ]);
    await vi.runAllTimersAsync();

    expect(calls(fetchMock)).toEqual(["rpc/get_post_extras"]);
    expect(postViewCountStore.getState().counts).toMatchObject({
      "1": 9,
      "2": 0
    });
  });

  it("asks for translations alone when no count is waiting", async () => {
    const fetchMock = vi.fn(async () => Response.json([]));
    vi.stubGlobal("fetch", fetchMock);

    await requestTranslationsWithViews(["h"], "en", signal);

    expect(calls(fetchMock)).toEqual(["rpc/get_post_translations"]);
  });

  it("falls back to the two old requests when the function is missing", async () => {
    const fetchMock = vi.fn(async (url: string) =>
      url.includes("get_post_extras")
        ? new Response("{}", { status: 404 })
        : Response.json([])
    );
    vi.stubGlobal("fetch", fetchMock);
    queuePostViewCounts(["11"]);

    await requestTranslationsWithViews(["h"], "en", signal);
    await vi.runAllTimersAsync();

    const made = calls(fetchMock);
    expect(made.slice(0, 2)).toEqual([
      "rpc/get_post_extras",
      "rpc/get_post_translations"
    ]);
    expect(made[2]).toMatch(/^post_view_counts\?/);
    expect(made).toHaveLength(3);
  });
});
