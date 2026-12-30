import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const recordPostViews = vi.hoisted(() =>
  vi.fn(async (ids: readonly string[]) =>
    Object.fromEntries(ids.map((id) => [id, 1]))
  )
);

vi.mock("@/helpers/supabase/postViewCounts", () => ({
  isRecordablePostViewId: () => true,
  recordPostViews
}));
vi.mock("@/helpers/isCrawler", () => ({ isCrawler: () => false }));
vi.mock("@/helpers/postViewDedupe", () => ({
  rememberRecordedPostViews: vi.fn(),
  wasPostViewRecordedRecently: () => false
}));
vi.mock("@/store/non-persisted/post/usePostViewCountStore", () => ({
  postViewCountStore: { getState: () => ({ ensureMinimumCount: vi.fn() }) }
}));
vi.mock("@/store/persisted/useAccountStore", () => ({
  accountStore: { getState: () => ({ currentAccount: null }) }
}));

const hidden: Array<() => void> = [];

const load = async () => {
  vi.resetModules();
  return import("@/helpers/supabase/enqueuePostView");
};

describe("enqueuePostView", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    hidden.length = 0;
    recordPostViews.mockClear();
    const page = {
      addEventListener: (name: string, listener: () => void) => {
        if (name === "pagehide") {
          hidden.push(listener);
        }
      },
      clearTimeout: (id: number) => clearTimeout(id),
      setTimeout: (work: () => void, ms: number) => setTimeout(work, ms)
    };
    vi.stubGlobal("window", page);
    vi.stubGlobal("document", { ...page, visibilityState: "visible" });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("collects the views of twenty seconds, however the reader pauses", async () => {
    const { enqueuePostView } = await load();

    for (let index = 0; index < 6; index += 1) {
      enqueuePostView(`${index}`);
      await vi.advanceTimersByTimeAsync(3000);
    }

    expect(recordPostViews).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2000);
    expect(recordPostViews).toHaveBeenCalledTimes(1);
    expect(recordPostViews.mock.calls[0]?.[0]).toHaveLength(6);
  });

  it("does not make a fast scroller wait", async () => {
    const { enqueuePostView } = await load();

    for (let index = 0; index < 30; index += 1) {
      enqueuePostView(`${index}`);
    }

    expect(recordPostViews).toHaveBeenCalledTimes(1);
    expect(recordPostViews.mock.calls[0]?.[0]).toHaveLength(30);
  });

  it("sends what is waiting when the page is left", async () => {
    const { enqueuePostView } = await load();
    enqueuePostView("1");
    enqueuePostView("2");

    for (const leave of hidden) {
      leave();
    }

    expect(recordPostViews).toHaveBeenCalledTimes(1);
    expect(recordPostViews.mock.calls[0]?.[0]).toEqual(["1", "2"]);
  });
});
