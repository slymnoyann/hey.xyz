import { describe, expect, it } from "vitest";
import {
  getPostFeedGroup,
  isPostForRouteSlug,
  postHasRenderableBody,
  shouldShowPostedInGroup
} from "@/helpers/postHelpers";
import type { AnyPostFragment } from "@/indexer/generated";

const textPost = (
  overrides: Partial<AnyPostFragment> & { id: string; slug: string }
): AnyPostFragment =>
  ({
    __typename: "Post",
    author: { __typename: "Account", address: "0x1" },
    id: overrides.id,
    metadata: {
      __typename: "TextOnlyMetadata",
      content: "10k HP",
      id: "meta-1"
    },
    slug: overrides.slug,
    ...overrides
  }) as AnyPostFragment;

describe("isPostForRouteSlug", () => {
  it("matches slug or id on the post itself", () => {
    const post = textPost({ id: "99", slug: "abc" });

    expect(isPostForRouteSlug(post, "abc")).toBe(true);
    expect(isPostForRouteSlug(post, "99")).toBe(true);
    expect(isPostForRouteSlug(post, "other")).toBe(false);
  });

  it("matches a repost via the original slug", () => {
    const post = {
      __typename: "Repost",
      id: "r1",
      repostOf: textPost({ id: "77", slug: "orig" }),
      slug: "repost-slug"
    } as AnyPostFragment;

    expect(isPostForRouteSlug(post, "orig")).toBe(true);
    expect(isPostForRouteSlug(post, "repost-slug")).toBe(true);
    expect(isPostForRouteSlug(post, "77")).toBe(true);
    expect(isPostForRouteSlug(post, "nope")).toBe(false);
  });

  it("rejects a cached post from a different route", () => {
    expect(
      isPostForRouteSlug(textPost({ id: "1", slug: "flower" }), "hp")
    ).toBe(false);
  });
});

describe("postHasRenderableBody", () => {
  it("is true when content is present", () => {
    expect(postHasRenderableBody(textPost({ id: "1", slug: "a" }))).toBe(true);
  });

  it("is false for a husk with no metadata body", () => {
    const husk = {
      __typename: "Post",
      author: { __typename: "Account", address: "0x1" },
      id: "1",
      metadata: { __typename: "TextOnlyMetadata", content: "", id: "m" },
      slug: "a"
    } as AnyPostFragment;

    expect(postHasRenderableBody(husk)).toBe(false);
  });
});

describe("getPostFeedGroup", () => {
  const financeGroup = {
    address: "0x347FF7aDEd47e7E13fFA2Fce58f547b90D4806cf",
    metadata: { name: "Finance" }
  };

  it("reads the group from the target post feed", () => {
    const post = textPost({
      feed: { group: financeGroup },
      id: "1",
      slug: "a"
    });

    expect(getPostFeedGroup(post)?.metadata?.name).toBe("Finance");
  });

  it("reads the group from a reposted original", () => {
    const post = {
      __typename: "Repost",
      id: "r1",
      repostOf: textPost({
        feed: { group: financeGroup },
        id: "77",
        slug: "orig"
      }),
      slug: "repost-slug"
    } as AnyPostFragment;

    expect(getPostFeedGroup(post)?.address).toBe(financeGroup.address);
  });

  it("hides the row on that community page", () => {
    const post = textPost({
      feed: { group: financeGroup },
      id: "1",
      slug: "a"
    });

    expect(shouldShowPostedInGroup(post, "/")).toBe(true);
    expect(shouldShowPostedInGroup(post, `/g/${financeGroup.address}`)).toBe(
      false
    );
  });
});
