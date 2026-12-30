import { describe, expect, it } from "vitest";
import { HEY_APP } from "@/data/constants";
import {
  buildSearchAccountsRequest,
  buildSearchGroupsRequest,
  buildSearchPostsRequest,
  buildSearchPostsTagRequest
} from "@/helpers/prefetchSearchPostsQuery";
import {
  AccountsOrderBy,
  GroupsOrderBy,
  PageSize,
  PostType
} from "@/indexer/generated";

describe("buildSearchPostsRequest", () => {
  it("requests Ten posts per page", () => {
    const request = buildSearchPostsRequest("  lens  ");

    expect(request).toEqual({
      filter: {
        apps: [HEY_APP],
        postTypes: [PostType.Root, PostType.Quote],
        searchQuery: "lens"
      },
      pageSize: PageSize.Ten
    });
  });

  it("normalizes hashtag queries to a topic token", () => {
    expect(buildSearchPostsRequest("#Hey")?.filter?.searchQuery).toBe("hey");
  });

  it("returns null when the Lens searchQuery would be shorter than 3 characters", () => {
    expect(buildSearchPostsRequest("hi")).toBeNull();
    expect(buildSearchPostsRequest("#ab")).toBeNull();
  });
});

describe("buildSearchPostsTagRequest", () => {
  it("asks for posts tagged with a single word, lowercased", () => {
    expect(buildSearchPostsTagRequest("  Ethereum ")).toEqual({
      filter: {
        apps: [HEY_APP],
        metadata: { tags: { oneOf: ["ethereum"] } },
        postTypes: [PostType.Root, PostType.Quote]
      },
      pageSize: PageSize.Ten
    });
  });

  it("strips the hash from hashtag queries", () => {
    expect(
      buildSearchPostsTagRequest("#Lens")?.filter?.metadata?.tags?.oneOf
    ).toEqual(["lens"]);
  });

  it("skips text that cannot be a tag", () => {
    expect(buildSearchPostsTagRequest("hello world")).toBeNull();
    expect(buildSearchPostsTagRequest("$AAPL")).toBeNull();
    expect(buildSearchPostsTagRequest("ab")).toBeNull();
    expect(buildSearchPostsTagRequest("fotoğraf")).toBeNull();
  });
});

describe("buildSearchAccountsRequest", () => {
  it("builds an accounts request for a local name query", () => {
    expect(buildSearchAccountsRequest("  @hey  ")).toEqual({
      filter: { searchBy: { localNameQuery: "hey" } },
      orderBy: AccountsOrderBy.BestMatch,
      pageSize: PageSize.Ten
    });
  });
});

describe("buildSearchGroupsRequest", () => {
  it("builds a groups request when the query is long enough", () => {
    expect(buildSearchGroupsRequest("hey")).toEqual({
      filter: { searchQuery: "hey" },
      orderBy: GroupsOrderBy.LatestFirst,
      pageSize: PageSize.Ten
    });
    expect(buildSearchGroupsRequest("hi")).toBeNull();
  });
});
