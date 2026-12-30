import { beforeEach, describe, expect, it, vi } from "vitest";
import { GroupProfileFeedType } from "@/data/enums";
import { buildGlobalAllPostsRequest } from "@/helpers/buildGlobalAllPostsRequest";
import { buildGroupFeedPostsRequest } from "@/helpers/buildGroupFeedPostsRequest";
import { warmPinnedHomeTab } from "@/helpers/warmPinnedHomeTab";

const warmFirstLinkPreviews = vi.hoisted(() => vi.fn());

vi.mock("@/helpers/firstLinkPreviews", () => ({ warmFirstLinkPreviews }));

const items = [{ id: "1" }];
const query = vi.fn();
const client = { query } as never;

beforeEach(() => {
  query.mockReset().mockResolvedValue({ data: { posts: { items } } });
  warmFirstLinkPreviews.mockClear();
});

describe("warmPinnedHomeTab", () => {
  it("asks for exactly the page the tab itself will read", async () => {
    warmPinnedHomeTab(client, {
      address: "all-posts",
      feedAddress: "",
      kind: "all-posts",
      name: "All posts"
    });
    warmPinnedHomeTab(client, {
      address: "0xgroup",
      feedAddress: "0xfeed",
      kind: "group",
      name: "Hey"
    });
    await vi.waitFor(() =>
      expect(warmFirstLinkPreviews).toHaveBeenCalledTimes(2)
    );

    expect(query.mock.calls.map(([options]) => options.variables)).toEqual([
      { request: buildGlobalAllPostsRequest() },
      {
        request: buildGroupFeedPostsRequest("0xfeed", GroupProfileFeedType.Feed)
      }
    ]);
    expect(query.mock.calls[0][0].fetchPolicy).toBe("cache-first");
    expect(warmFirstLinkPreviews).toHaveBeenCalledWith(items);
  });

  it("leaves a failure to the tab", async () => {
    query.mockRejectedValue(new Error("offline"));
    warmPinnedHomeTab(client, {
      address: "all-posts",
      feedAddress: "",
      kind: "all-posts",
      name: "All posts"
    });
    await Promise.resolve();

    expect(warmFirstLinkPreviews).not.toHaveBeenCalled();
  });
});
