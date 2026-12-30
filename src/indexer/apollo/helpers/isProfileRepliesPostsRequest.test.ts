import { describe, expect, it } from "vitest";
import { PostType } from "@/indexer/generated";
import { isProfileRepliesPostsRequest } from "./isProfileRepliesPostsRequest";

describe("isProfileRepliesPostsRequest", () => {
  it("matches profile replies authors + Comment-only filter", () => {
    expect(
      isProfileRepliesPostsRequest({
        request: {
          filter: {
            apps: ["0xapp"],
            authors: ["0xabc"],
            postTypes: [PostType.Comment]
          },
          pageSize: "TEN"
        }
      })
    ).toBe(true);
  });

  it("rejects feed / media / collects shapes", () => {
    expect(
      isProfileRepliesPostsRequest({
        request: {
          filter: {
            authors: ["0xabc"],
            postTypes: [PostType.Root, PostType.Repost, PostType.Quote]
          }
        }
      })
    ).toBe(false);

    expect(
      isProfileRepliesPostsRequest({
        request: {
          filter: {
            authors: ["0xabc"],
            metadata: { mainContentFocus: ["IMAGE"] },
            postTypes: [PostType.Comment]
          }
        }
      })
    ).toBe(false);

    expect(
      isProfileRepliesPostsRequest({
        request: {
          filter: {
            collectedBy: { account: "0xabc" },
            postTypes: [PostType.Comment]
          }
        }
      })
    ).toBe(false);
  });

  it("matches string COMMENT enums from Apollo store args", () => {
    expect(
      isProfileRepliesPostsRequest({
        request: {
          filter: {
            authors: ["0xabc"],
            postTypes: ["COMMENT"]
          }
        }
      })
    ).toBe(true);
  });
});
