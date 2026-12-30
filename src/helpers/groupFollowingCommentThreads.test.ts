import { describe, expect, it } from "vitest";
import {
  groupFollowingCommentThreads,
  isDirectReply
} from "@/helpers/groupFollowingCommentThreads";
import type { TimelineItemFragment } from "@/indexer/generated";

const authorObj = (address: string, isFollowedByMe?: boolean) => ({
  address,
  ...(typeof isFollowedByMe === "boolean"
    ? { operations: { isFollowedByMe } }
    : {})
});

const post = (
  id: string,
  author: string,
  isFollowedByMe?: boolean
): TimelineItemFragment =>
  ({
    id,
    primary: {
      __typename: "Post",
      author: authorObj(author, isFollowedByMe),
      commentOn: null,
      id,
      root: null
    },
    reposts: []
  }) as TimelineItemFragment;

const comment = (
  id: string,
  author: string,
  parentId: string,
  parentAuthor: string,
  threadRootId?: string,
  options?: {
    isFollowedByMe?: boolean;
    parentFollowed?: boolean;
    rootAuthor?: string;
    rootFollowed?: boolean;
  }
): TimelineItemFragment =>
  ({
    id,
    primary: {
      __typename: "Post",
      author: authorObj(author, options?.isFollowedByMe),
      commentOn: {
        __typename: "Post",
        author: authorObj(parentAuthor, options?.parentFollowed),
        commentOn: threadRootId
          ? {
              __typename: "Post",
              author: authorObj(
                options?.rootAuthor ?? "0xRoot",
                options?.rootFollowed
              ),
              commentOn: null,
              id: threadRootId
            }
          : null,
        id: parentId
      },
      id,
      root: threadRootId ? { id: threadRootId } : undefined
    },
    reposts: []
  }) as TimelineItemFragment;

const rootWithComments = (
  root: TimelineItemFragment,
  rowComments: TimelineItemFragment[],
  idSuffix?: string
): TimelineItemFragment =>
  ({
    ...root,
    comments: rowComments.map((row) => row.primary),
    id: `${String(root.id)}:${idSuffix ?? rowComments.map((r) => String(r.id)).join(",")}`
  }) as TimelineItemFragment;

describe("groupFollowingCommentThreads", () => {
  it("merges bundled and separate rows of one root post in a single pass", () => {
    const root = post("root", "0xBob");
    const parentComment = comment("c1", "0xAlice", "root", "0xBob");
    const reply = comment("r1", "0xBob", "c1", "0xAlice", "root");

    const grouped = groupFollowingCommentThreads([
      rootWithComments(root, [parentComment, reply])
    ]);

    expect(grouped).toHaveLength(1);
    expect(grouped[0]?.primary.id).toBe("root");
    expect(grouped[0]?.comments?.map((row) => row.id)).toEqual(["c1", "r1"]);
    expect(grouped[0]?.hasGapBeforeFirstComment).toBe(false);
  });

  it("drops the duplicate root card when the same comment repeats", () => {
    const root = post("root", "0xBob");
    const parentComment = comment("c1", "0xAlice", "root", "0xBob");
    const reply = comment("r1", "0xBob", "c1", "0xAlice", "root");

    const grouped = groupFollowingCommentThreads([
      rootWithComments(root, [parentComment]),
      rootWithComments(root, [parentComment], "dup"),
      rootWithComments(root, [reply])
    ]);

    expect(grouped).toHaveLength(1);
    expect(grouped[0]?.comments?.map((row) => row.id)).toEqual(["c1", "r1"]);
  });

  it("keeps an intermediate parent comment above its reply", () => {
    const reply = comment("r1", "0xBob", "c1", "0xAlice", "root");

    const grouped = groupFollowingCommentThreads([reply]);

    expect(grouped).toHaveLength(1);
    expect(grouped[0]?.primary.id).toBe("root");
    expect(grouped[0]?.comments?.map((row) => row.id)).toEqual(["c1", "r1"]);
  });

  it("shows only the single newest direct comment instead of stacking unrelated siblings", () => {
    const root = post("root", "0xPixelFoxy");
    const rows = ["c3", "c2", "c1"].map((id) => {
      const row = comment(id, `0x${id}`, "root", "0xPixelFoxy");
      row.primary.timestamp = `2026-12-0${id[1]}T00:00:00Z`;
      return rootWithComments(root, [row]);
    });

    const grouped = groupFollowingCommentThreads([...rows, root]);

    expect(grouped).toHaveLength(1);
    expect(grouped[0]?.comments?.map((row) => row.id)).toEqual(["c3"]);
    expect(grouped[0]?.hiddenCommentCount).toBe(2);
    expect(grouped[0]?.hasGapBeforeFirstComment).toBe(false);
  });

  it("prefers the author's own self-thread continuation under their root post", () => {
    const root = post("root", "0xAuthor", true);
    const selfReply = comment(
      "self1",
      "0xAuthor",
      "root",
      "0xAuthor",
      undefined,
      {
        isFollowedByMe: true,
        parentFollowed: true
      }
    );
    selfReply.primary.timestamp = "2026-12-01T00:00:00Z";
    const otherReply = comment(
      "other1",
      "0xFriend",
      "root",
      "0xAuthor",
      undefined,
      {
        isFollowedByMe: true,
        parentFollowed: true
      }
    );
    otherReply.primary.timestamp = "2026-12-02T00:00:00Z";

    const grouped = groupFollowingCommentThreads(
      [rootWithComments(root, [otherReply, selfReply])],
      { viewerAddress: "0xViewer" }
    );

    expect(grouped).toHaveLength(1);
    expect(grouped[0]?.comments?.map((row) => row.id)).toEqual(["self1"]);
    expect(grouped[0]?.hiddenCommentCount).toBe(1);
  });

  it("shows a parent-reply dialogue pair when the newest comment answers another comment", () => {
    const root = post("root", "0xA");
    const chainReply = (id: string, parentId: string, day: number) => {
      const row = comment(id, `0x${id}`, parentId, "0xB", "root");
      row.primary.timestamp = `2026-12-0${day}T00:00:00Z`;
      return row;
    };

    const grouped = groupFollowingCommentThreads([
      rootWithComments(root, [chainReply("r3", "c1", 4)]),
      rootWithComments(root, [chainReply("r2", "c1", 3)])
    ]);

    expect(grouped[0]?.comments?.map((row) => row.id)).toEqual(["c1", "r3"]);
    expect(grouped[0]?.hiddenCommentCount).toBe(1);
  });

  it("flags hasGapBeforeFirstComment when the visible branch skips intermediate replies", () => {
    const root = post("root", "0xRoot");
    // `c2` answers `c1`, and GraphQL only gave 1 level of `commentOn` (`c1` has no `commentOn`).
    const deepReply = {
      id: "deep",
      primary: {
        __typename: "Post",
        author: authorObj("0xB"),
        commentOn: {
          __typename: "Post",
          author: authorObj("0xA"),
          commentOn: null,
          id: "c1"
        },
        id: "c2"
      },
      reposts: []
    } as unknown as TimelineItemFragment;

    const grouped = groupFollowingCommentThreads([
      rootWithComments(root, [deepReply])
    ]);

    expect(grouped).toHaveLength(1);
    expect(grouped[0]?.comments?.map((row) => row.id)).toEqual(["c1", "c2"]);
    expect(grouped[0]?.hasGapBeforeFirstComment).toBe(true);
  });

  it("applies the X / Bluesky rule: drops followed user replies to unfollowed strangers", () => {
    const strangerRoot = post("stranger-root", "0xStranger", false);
    const followedReply = comment(
      "c1",
      "0xFriend",
      "stranger-root",
      "0xStranger",
      undefined,
      { isFollowedByMe: true, parentFollowed: false }
    );

    const grouped = groupFollowingCommentThreads(
      [rootWithComments(strangerRoot, [followedReply])],
      { viewerAddress: "0xViewer" }
    );

    expect(grouped).toHaveLength(0);
  });

  it("keeps dialogues between two followed accounts and viewer-involved threads", () => {
    const friendARoot = post("friend-root", "0xFriendA", true);
    const friendBReply = comment(
      "c1",
      "0xFriendB",
      "friend-root",
      "0xFriendA",
      undefined,
      { isFollowedByMe: true, parentFollowed: true }
    );
    const viewerRoot = post("viewer-root", "0xViewer", false);
    const replyToViewer = comment(
      "c2",
      "0xFriendA",
      "viewer-root",
      "0xViewer",
      undefined,
      { isFollowedByMe: true, parentFollowed: false }
    );

    const grouped = groupFollowingCommentThreads(
      [
        rootWithComments(friendARoot, [friendBReply]),
        rootWithComments(viewerRoot, [replyToViewer])
      ],
      { viewerAddress: "0xViewer" }
    );

    expect(grouped).toHaveLength(2);
    expect(grouped[0]?.primary.id).toBe("friend-root");
    expect(grouped[0]?.comments?.map((row) => row.id)).toEqual(["c1"]);
    expect(grouped[1]?.primary.id).toBe("viewer-root");
    expect(grouped[1]?.comments?.map((row) => row.id)).toEqual(["c2"]);
  });

  it("collects everyone who reposted a post", () => {
    const root = post("root", "0xA");
    const reposted = (id: string) =>
      ({ ...root, id, reposts: [{ id }] }) as unknown as TimelineItemFragment;

    const grouped = groupFollowingCommentThreads([
      reposted("one"),
      post("between", "0xB"),
      reposted("two")
    ]);

    expect(grouped).toHaveLength(2);
    expect(grouped[0]?.reposts.map((row) => row.id)).toEqual(["one", "two"]);
  });

  it("keeps a reposted comment on its own row", () => {
    const reply = {
      ...comment("c1", "0xB", "root", "0xA"),
      reposts: [{ id: "repost" }]
    } as unknown as TimelineItemFragment;

    const grouped = groupFollowingCommentThreads([reply]);

    expect(grouped[0]?.primary.id).toBe("c1");
    expect(grouped[0]?.reposts).toHaveLength(1);
  });

  it("keeps rows for different root posts separate", () => {
    const firstRoot = post("root-1", "0xBob");
    const secondRoot = post("root-2", "0xCarol");
    const firstComment = comment("c1", "0xAlice", "root-1", "0xBob");
    const secondComment = comment("c2", "0xDave", "root-2", "0xCarol");

    const grouped = groupFollowingCommentThreads([
      rootWithComments(firstRoot, [firstComment]),
      rootWithComments(secondRoot, [secondComment])
    ]);

    expect(grouped).toHaveLength(2);
    expect(grouped[0]?.primary.id).toBe("root-1");
    expect(grouped[1]?.primary.id).toBe("root-2");
  });

  it("passes plain posts through untouched", () => {
    const first = post("p1", "0xA");
    const second = post("p2", "0xB");

    const grouped = groupFollowingCommentThreads([first, second]);

    expect(grouped).toHaveLength(2);
    expect(grouped[0]?.comments).toEqual([]);
    expect(grouped[1]?.primary.id).toBe("p2");
  });
});

describe("isDirectReply", () => {
  const first = comment("c1", "0xA", "root", "0xRoot").primary;

  it("does not join two separate comments on the same post", () => {
    const second = comment("c2", "0xB", "root", "0xRoot").primary;

    expect(isDirectReply(second, first)).toBe(false);
  });

  it("joins a reply to the comment it answers", () => {
    const reply = comment("r1", "0xB", "c1", "0xA", "root").primary;

    expect(isDirectReply(reply, first)).toBe(true);
  });

  it("joins nothing past the last comment", () => {
    expect(isDirectReply(undefined, first)).toBe(false);
  });
});
