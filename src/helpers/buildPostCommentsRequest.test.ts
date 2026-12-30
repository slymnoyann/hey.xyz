import { describe, expect, it } from "vitest";
import { buildPostCommentsRequest } from "@/helpers/buildPostCommentsRequest";
import {
  PageSize,
  PostReferenceType,
  PostVisibilityFilter,
  ReferenceRelevancyFilter
} from "@/indexer/generated";

describe("buildPostCommentsRequest", () => {
  it("matches the comment panel's first page by default", () => {
    expect(buildPostCommentsRequest("0x01")).toEqual({
      pageSize: PageSize.Ten,
      referencedPost: "0x01",
      referenceTypes: [PostReferenceType.CommentOn],
      relevancyFilter: ReferenceRelevancyFilter.Relevant,
      visibilityFilter: PostVisibilityFilter.Visible
    });
  });

  it("keeps the same page size for not-relevant and hidden pages", () => {
    const request = buildPostCommentsRequest("0x02", {
      relevancyFilter: ReferenceRelevancyFilter.NotRelevant,
      visibilityFilter: PostVisibilityFilter.Hidden
    });

    expect(request.pageSize).toBe(PageSize.Ten);
    expect(request.referenceTypes).toEqual([PostReferenceType.CommentOn]);
    expect(request.relevancyFilter).toBe(ReferenceRelevancyFilter.NotRelevant);
    expect(request.visibilityFilter).toBe(PostVisibilityFilter.Hidden);
  });
});
