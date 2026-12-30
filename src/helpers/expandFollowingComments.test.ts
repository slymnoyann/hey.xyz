import { describe, expect, it } from "vitest";
import { expandFollowingCommentItems } from "@/helpers/expandFollowingComments";
import type { TimelineItemFragment } from "@/indexer/generated";

const comment = (
  id: string,
  author: string,
  parentAuthor: string
): TimelineItemFragment =>
  ({
    id,
    primary: {
      __typename: "Post",
      author: { address: author },
      commentOn: {
        __typename: "Post",
        author: { address: parentAuthor },
        id: `parent-${id}`
      },
      id
    },
    reposts: []
  }) as TimelineItemFragment;

const post = (id: string, author: string): TimelineItemFragment =>
  ({
    id,
    primary: {
      __typename: "Post",
      author: { address: author },
      commentOn: null,
      id
    },
    reposts: []
  }) as TimelineItemFragment;

describe("expandFollowingCommentItems", () => {
  it("splits bundled comments into one row each", () => {
    const root = post("root", "0xRoot");
    const first = comment("c1", "0xErin", "0xRoot");
    const second = comment("c2", "0xErin", "0xRoot");

    if (first.primary.commentOn) {
      first.primary.commentOn.id = "root";
    }

    if (second.primary.commentOn) {
      second.primary.commentOn.id = "root";
    }

    const item = {
      ...root,
      comments: [first.primary, second.primary],
      id: "bundle",
      primary: { ...root.primary, id: "root" }
    } as TimelineItemFragment;

    const expanded = expandFollowingCommentItems([item]);

    expect(expanded).toHaveLength(2);
    expect(expanded[0]?.comments).toHaveLength(1);
    expect(expanded[0]?.comments?.[0]?.id).toBe("c1");
    expect(expanded[1]?.comments?.[0]?.id).toBe("c2");
  });

  it("keeps a reply to a comment with the root post as primary", () => {
    const root = post("root", "0xRoot");
    const reply = comment("reply", "0xAlice", "0xErin");
    const item = {
      ...root,
      comments: [reply.primary],
      id: "bundle",
      primary: { ...root.primary, id: "root" }
    } as TimelineItemFragment;

    const expanded = expandFollowingCommentItems([item]);

    expect(expanded).toHaveLength(1);
    expect(expanded[0]?.primary.id).toBe("root");
    expect(expanded[0]?.comments).toHaveLength(1);
    expect(expanded[0]?.comments?.[0]?.id).toBe("reply");
    expect(expanded[0]?.comments?.[0]?.commentOn?.id).toBe("parent-reply");
  });

  it("does not repeat a comment that already appeared", () => {
    const first = comment("c1", "0xErin", "0xRoot");
    const again = {
      ...first,
      id: "again"
    };

    expect(expandFollowingCommentItems([first, again])).toHaveLength(1);
  });
});
