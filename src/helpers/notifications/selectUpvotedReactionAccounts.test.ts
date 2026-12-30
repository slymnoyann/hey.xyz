import { describe, expect, it } from "vitest";
import { selectUpvotedReactionAccounts } from "@/helpers/notifications/selectUpvotedReactionAccounts";
import { PostReactionType } from "@/indexer/generated";

describe("selectUpvotedReactionAccounts", () => {
  it("keeps upvote accounts and drops downvote accounts", () => {
    const upvoted = selectUpvotedReactionAccounts({
      reactions: [
        {
          account: { __typename: "Account", address: "0x1" },
          reactions: [
            {
              reactedAt: "2026-01-01T00:00:00.000Z",
              reaction: PostReactionType.Upvote
            }
          ]
        },
        {
          account: { __typename: "Account", address: "0x2" },
          reactions: [
            {
              reactedAt: "2026-01-01T00:00:00.000Z",
              reaction: PostReactionType.Downvote
            }
          ]
        }
      ]
    } as never);

    expect(upvoted.map((entry) => entry.account?.address)).toEqual(["0x1"]);
  });

  it("uses the latest reaction when an account has both", () => {
    const upvoted = selectUpvotedReactionAccounts({
      reactions: [
        {
          account: { __typename: "Account", address: "0x1" },
          reactions: [
            {
              reactedAt: "2026-01-01T00:00:00.000Z",
              reaction: PostReactionType.Upvote
            },
            {
              reactedAt: "2026-01-02T00:00:00.000Z",
              reaction: PostReactionType.Downvote
            }
          ]
        }
      ]
    } as never);

    expect(upvoted).toHaveLength(0);
  });

  it("counts a like when the account liked at the same time or later", () => {
    const upvoted = selectUpvotedReactionAccounts({
      reactions: [
        {
          account: { __typename: "Account", address: "0x1" },
          reactions: [
            {
              reactedAt: "2026-01-02T00:00:00.000Z",
              reaction: PostReactionType.Downvote
            },
            {
              reactedAt: "2026-01-02T00:00:00.000Z",
              reaction: PostReactionType.Upvote
            }
          ]
        },
        {
          account: { __typename: "Account", address: "0x2" },
          reactions: [
            {
              reactedAt: "2026-01-01T00:00:00.000Z",
              reaction: PostReactionType.Downvote
            },
            {
              reactedAt: "2026-01-03T00:00:00.000Z",
              reaction: PostReactionType.Upvote
            }
          ]
        }
      ]
    } as never);

    expect(upvoted.map((entry) => entry.account?.address)).toEqual([
      "0x1",
      "0x2"
    ]);
  });

  it("ignores accounts with no reaction", () => {
    expect(
      selectUpvotedReactionAccounts({
        reactions: [
          { account: { __typename: "Account", address: "0x1" }, reactions: [] }
        ]
      } as never)
    ).toEqual([]);
  });
});
