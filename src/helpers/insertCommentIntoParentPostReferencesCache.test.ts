import { ApolloClient, InMemoryCache } from "@apollo/client";
import { describe, expect, it } from "vitest";
import { insertCommentIntoParentPostReferencesCache } from "@/helpers/insertCommentIntoParentPostReferencesCache";
import {
  PageSize,
  type PostFragment,
  PostReferencesDocument,
  PostReferenceType,
  PostVisibilityFilter,
  ReferenceRelevancyFilter
} from "@/indexer/generated";

const PARENT_ID = "parent-1";
const COMMENT_ID = "comment-1";

const buildComment = (id: string): PostFragment =>
  ({
    __typename: "Post",
    author: {
      __typename: "Account",
      address: "0x1111111111111111111111111111111111111111"
    },
    id,
    isDeleted: false,
    metadata: { __typename: "TextOnlyMetadata", content: "hi" },
    stats: {
      __typename: "PostStats",
      comments: 0,
      downvotes: 0,
      quotes: 0,
      reposts: 0,
      tips: 0,
      upvotes: 0
    },
    timestamp: new Date().toISOString()
  }) as PostFragment;

describe("insertCommentIntoParentPostReferencesCache", () => {
  it("prepends the comment into an existing Relevant Ten page", () => {
    const cache = new InMemoryCache({
      typePolicies: {
        Query: {
          fields: {
            postReferences: {
              keyArgs: [
                "request",
                [
                  "pageSize",
                  "referencedPost",
                  "referenceTypes",
                  "relevancyFilter",
                  "visibilityFilter"
                ]
              ]
            }
          }
        }
      }
    });
    const client = new ApolloClient({ cache, uri: "http://localhost" });

    const variables = {
      request: {
        pageSize: PageSize.Ten,
        referencedPost: PARENT_ID,
        referenceTypes: [PostReferenceType.CommentOn],
        relevancyFilter: ReferenceRelevancyFilter.Relevant,
        visibilityFilter: PostVisibilityFilter.Visible
      }
    };

    cache.writeQuery({
      data: {
        postReferences: {
          __typename: "PaginatedAnyPostsResult",
          items: [buildComment("existing")],
          pageInfo: {
            __typename: "PaginatedResultInfo",
            next: null,
            prev: null
          }
        }
      },
      query: PostReferencesDocument,
      variables
    });

    const wrote = insertCommentIntoParentPostReferencesCache(
      client,
      PARENT_ID,
      buildComment(COMMENT_ID)
    );

    expect(wrote).toBe(true);

    const extracted = cache.extract() as Record<string, unknown>;
    const rootQuery = extracted.ROOT_QUERY as Record<string, unknown>;
    const referenceEntry = Object.entries(rootQuery).find(([key]) =>
      key.startsWith("postReferences:")
    )?.[1] as { items?: Array<{ __ref?: string }> } | undefined;

    expect(referenceEntry?.items?.[0]?.__ref).toBe(`Post:${COMMENT_ID}`);
    expect(
      referenceEntry?.items?.some((item) => item.__ref === "Post:existing")
    ).toBe(true);
  });

  it("returns false when no parent postReferences cache exists", () => {
    const client = new ApolloClient({
      cache: new InMemoryCache(),
      uri: "http://localhost"
    });

    expect(
      insertCommentIntoParentPostReferencesCache(
        client,
        PARENT_ID,
        buildComment(COMMENT_ID)
      )
    ).toBe(false);
  });
});
