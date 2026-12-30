import { describe, expect, it } from "vitest";
import { postReferenceItemsIncludeComment } from "@/helpers/publish/pollCommentThreadReferencesCatchUp";
import type { AnyPostFragment } from "@/indexer/generated";

const buildComment = (id: string): AnyPostFragment =>
  ({
    __typename: "Post",
    id
  }) as AnyPostFragment;

describe("postReferenceItemsIncludeComment", () => {
  it("matches canonical and receipt post ids case-insensitively", () => {
    const items = [
      buildComment(
        "60307137773487749652371247769408834693049309342010039689128743331671651034255"
      )
    ];

    expect(
      postReferenceItemsIncludeComment(items, [
        "60307137773487749652371247769408834693049309342010039689128743331671651034255"
      ])
    ).toBe(true);
  });

  it("returns false when comment ids are missing", () => {
    expect(postReferenceItemsIncludeComment([buildComment("1")], [])).toBe(
      false
    );
    expect(postReferenceItemsIncludeComment([], ["1"])).toBe(false);
  });
});
