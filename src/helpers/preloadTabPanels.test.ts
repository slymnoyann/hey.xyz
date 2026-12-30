import { beforeEach, describe, expect, it, vi } from "vitest";

const kept = vi.hoisted(() => new Set<string>());
const shouldSkip = vi.hoisted(() => vi.fn(() => false));

vi.mock("@/helpers/firstScreenModules", () => ({
  keepFirstScreenModule: async (name: string) => {
    kept.add(name);
  }
}));
vi.mock("@/helpers/whenPageSettled", () => ({
  whenPageSettled: () => Promise.resolve()
}));
vi.mock("@/helpers/prefetchGuestHomeFeed", () => ({
  preloadHomeTimelineChunk: () => Promise.resolve({})
}));
vi.mock("@/helpers/navigation/prefetchGuards", () => ({
  shouldSkipNetworkPrefetch: shouldSkip
}));
vi.mock("@/components/Account/AccountMediaGrid", () => ({}));
vi.mock("@/components/Group/GroupFeed", () => ({}));
vi.mock("@/components/Home/HomePinnedAllPosts", () => ({}));
vi.mock("@/components/Post/DiscussionFeedThread", () => ({}));

const page = { addEventListener: vi.fn(), hidden: false };

beforeEach(() => {
  vi.resetModules();
  kept.clear();
  shouldSkip.mockReturnValue(false);
  page.hidden = false;
  page.addEventListener.mockReset();
  vi.stubGlobal("document", page);
});

describe("preloadHomeTabPanels", () => {
  it("leaves a member's tabs out for a guest, and adds them after sign-in", async () => {
    const { preloadHomeTabPanels } = await import("./preloadTabPanels");
    preloadHomeTabPanels({ isMember: false });
    await vi.waitFor(() => expect([...kept]).toEqual(["HomePinnedAllPosts"]));

    preloadHomeTabPanels({ isMember: true });
    await vi.waitFor(() =>
      expect([...kept]).toEqual([
        "HomePinnedAllPosts",
        "HomeTimeline",
        "GroupFeed"
      ])
    );
  });

  it("asks for nothing on a line the reader wants to spare", async () => {
    shouldSkip.mockReturnValue(true);
    const { preloadProfileTabPanels } = await import("./preloadTabPanels");
    preloadProfileTabPanels();
    await vi.waitFor(() => expect(shouldSkip).toHaveBeenCalled());

    expect(kept.size).toBe(0);
  });

  it("waits for the reader when the page opened in a background tab", async () => {
    page.hidden = true;
    const { preloadProfileTabPanels } = await import("./preloadTabPanels");
    preloadProfileTabPanels();
    await Promise.resolve();

    expect(kept.size).toBe(0);

    page.addEventListener.mock.calls[0][1]();
    await vi.waitFor(() =>
      expect([...kept]).toEqual(["AccountMediaGrid", "DiscussionFeedThread"])
    );
  });
});
