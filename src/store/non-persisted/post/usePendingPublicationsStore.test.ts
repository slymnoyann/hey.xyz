import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LENS_GLOBAL_FEED } from "@/data/constants";
import type { AccountFragment, PostFragment } from "@/indexer/generated";
import {
  addPendingPublication,
  attachIndexedPendingPublication,
  PENDING_PUBLICATION_CONFIRMED_TTL_MS,
  PENDING_PUBLICATION_MAX_TTL_MS,
  type PendingPublicationInput,
  pendingPublicationsStore,
  removePendingPublication,
  removePendingPublicationsByPostIds,
  resetPendingPublications,
  selectPendingPublicationsForScope,
  setPendingPublicationPostId
} from "./usePendingPublicationsStore";

const ME = "0x1111111111111111111111111111111111111111";
const GROUP_FEED = "0x3333333333333333333333333333333333333333";

const input = (
  overrides: Partial<PendingPublicationInput> = {}
): PendingPublicationInput => ({
  attachments: [],
  author: { address: ME } as AccountFragment,
  content: "gm",
  feedAddress: LENS_GLOBAL_FEED,
  kind: "post",
  parentPostId: null,
  quotedPost: null,
  repostOf: null,
  ...overrides
});

const entries = () => pendingPublicationsStore.getState().entries;
const none = new Set<string>();

describe("usePendingPublicationsStore", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetPendingPublications();
  });

  afterEach(() => {
    resetPendingPublications();
    vi.useRealTimers();
  });

  it("adds newest first and tracks receipt and indexed ids", () => {
    const first = addPendingPublication(input({ content: "one" }));
    const second = addPendingPublication(input({ content: "two" }));

    expect(entries().map((entry) => entry.content)).toEqual(["two", "one"]);

    setPendingPublicationPostId(first, "0xaa");
    expect(entries()[1].postId).toBe("0xaa");

    attachIndexedPendingPublication(second, {
      __typename: "Post",
      id: "0xbb"
    } as PostFragment);
    expect(entries()[0].postId).toBe("0xbb");
    expect(entries()[0].indexedPost?.id).toBe("0xbb");
  });

  it("removes on failure and when a feed lists the post", () => {
    const failed = addPendingPublication(input());
    const listed = addPendingPublication(input());
    setPendingPublicationPostId(listed, "0xcc");

    removePendingPublication(failed);
    removePendingPublicationsByPostIds(new Set(["0xcc"]));

    expect(entries()).toHaveLength(0);
  });

  it("expires confirmed entries sooner than unconfirmed ones", () => {
    const confirmed = addPendingPublication(input());
    addPendingPublication(input());
    setPendingPublicationPostId(confirmed, "0xdd");

    vi.advanceTimersByTime(PENDING_PUBLICATION_CONFIRMED_TTL_MS);
    expect(entries()).toHaveLength(1);
    expect(entries()[0].postId).toBeNull();

    vi.advanceTimersByTime(PENDING_PUBLICATION_MAX_TTL_MS);
    expect(entries()).toHaveLength(0);
  });

  it("routes entries to the feeds that would show them", () => {
    addPendingPublication(input({ kind: "post" }));
    addPendingPublication(input({ feedAddress: GROUP_FEED, kind: "post" }));
    addPendingPublication(input({ kind: "comment", parentPostId: "0xp" }));
    addPendingPublication(input({ feedAddress: null, kind: "repost" }));

    const kinds = (
      scope: Parameters<typeof selectPendingPublicationsForScope>[1]
    ) =>
      selectPendingPublicationsForScope(entries(), scope, none).map(
        (entry) =>
          `${entry.kind}:${entry.feedAddress === GROUP_FEED ? "group" : "-"}`
      );

    expect(kinds({ type: "home" })).toEqual(["repost:-", "post:-"]);
    expect(kinds({ feedAddress: GROUP_FEED, type: "group" })).toEqual([
      "post:group"
    ]);
    expect(kinds({ parentPostId: "0xp", type: "comments" })).toEqual([
      "comment:-"
    ]);
    expect(kinds({ parentPostId: "0xq", type: "comments" })).toEqual([]);
    expect(
      kinds({
        address: ME.toUpperCase().replace("0X", "0x"),
        replies: false,
        type: "account"
      })
    ).toEqual(["repost:-", "post:group", "post:-"]);
    expect(kinds({ address: ME, replies: true, type: "account" })).toEqual([
      "comment:-"
    ]);
    expect(
      kinds({ address: GROUP_FEED, replies: false, type: "account" })
    ).toEqual([]);
  });

  it("skips a repost card while its original is already listed", () => {
    addPendingPublication(
      input({
        feedAddress: null,
        kind: "repost",
        repostOf: { __typename: "Post", id: "0xorig" } as PostFragment
      })
    );

    expect(
      selectPendingPublicationsForScope(
        entries(),
        { type: "home" },
        new Set(["0xorig"])
      )
    ).toHaveLength(0);
    expect(
      selectPendingPublicationsForScope(entries(), { type: "home" }, none)
    ).toHaveLength(1);
    expect(entries()).toHaveLength(1);
  });

  it("hides entries the feed already renders", () => {
    const id = addPendingPublication(input());
    setPendingPublicationPostId(id, "0xee");

    expect(
      selectPendingPublicationsForScope(
        entries(),
        { type: "home" },
        new Set(["0xee"])
      )
    ).toHaveLength(0);
  });
});
