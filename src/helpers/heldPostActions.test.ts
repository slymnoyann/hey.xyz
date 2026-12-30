import {
  ApolloClient,
  ApolloLink,
  gql,
  InMemoryCache,
  Observable
} from "@apollo/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  applyHeldPostActions,
  HELD_POST_ACTION_MS,
  type HeldCountField,
  holdPostAction,
  releasePostAction,
  resetHeldPostActionsForTests
} from "@/helpers/heldPostActions";
import {
  finalizeOptimisticRepostPublish,
  finalizeOptimisticRepostUndo
} from "@/helpers/optimisticShareStatActions";
import { heldPostActionsLink } from "@/indexer/apollo/heldPostActionsLink";
import { optimisticShareStatStore } from "@/store/non-persisted/post/useOptimisticShareStatStore";
import { accountStore } from "@/store/persisted/useAccountStore";

const post = (count: number, flag = false) => ({
  __typename: "Post",
  id: "p1",
  operations: {
    hasBookmarked: flag,
    hasCommented: { onChain: flag, optimistic: flag },
    hasQuoted: { onChain: flag, optimistic: flag },
    hasReposted: { onChain: flag, optimistic: flag },
    hasSimpleCollected: flag,
    hasTipped: flag,
    hasUpvoted: flag
  },
  stats: {
    bookmarks: count,
    collects: count,
    comments: count,
    quotes: count,
    reposts: count,
    tips: count,
    upvotes: count
  }
});

beforeEach(() => {
  vi.useFakeTimers();
  resetHeldPostActionsForTests();
  accountStore.setState({ currentAccount: undefined });
});
afterEach(() => vi.useRealTimers());

const FIELDS: [HeldCountField, keyof ReturnType<typeof post>["operations"]][] =
  [
    ["upvotes", "hasUpvoted"],
    ["reposts", "hasReposted"],
    ["quotes", "hasQuoted"],
    ["comments", "hasCommented"],
    ["bookmarks", "hasBookmarked"],
    ["tips", "hasTipped"],
    ["collects", "hasSimpleCollected"]
  ];

describe("heldPostActions", () => {
  it.each(FIELDS)("keeps %s up through lagging responses", (field, flag) => {
    holdPostAction("p1", field, true, 24);
    for (const raw of [24, 23, 24, 23]) {
      const result = applyHeldPostActions({ posts: { items: [post(raw)] } });
      const item = result.posts.items[0];
      expect(item.stats[field]).toBe(24);
      const value = item.operations[flag];
      expect(typeof value === "boolean" ? value : value.optimistic).toBe(true);
    }
    expect(applyHeldPostActions(post(30)).stats[field]).toBe(30);
  });

  it.each(FIELDS)("keeps %s down after an undo", (field, flag) => {
    holdPostAction("p1", field, true, 24);
    holdPostAction("p1", field, false, 23);
    const item = applyHeldPostActions({ post: post(24, true) }).post;
    expect(item.stats[field]).toBe(23);
    const value = item.operations[flag];
    expect(typeof value === "boolean" ? value : value.onChain).toBe(false);
  });

  it("reaches nested reposts without mutating the payload", () => {
    holdPostAction("p1", "upvotes", true, 24);
    const data = Object.freeze({ id: "r", repostOf: Object.freeze(post(23)) });
    expect(applyHeldPostActions(data).repostOf.stats.upvotes).toBe(24);
    expect(data.repostOf.stats.upvotes).toBe(23);
  });

  it("lets go on failure, on expiry and on account switch", () => {
    const data = post(23);
    holdPostAction("p1", "upvotes", true, 24);
    releasePostAction("p1", "upvotes");
    expect(applyHeldPostActions(data)).toBe(data);

    holdPostAction("p1", "upvotes", true, 24);
    vi.advanceTimersByTime(HELD_POST_ACTION_MS);
    expect(applyHeldPostActions(data)).toBe(data);

    holdPostAction("p1", "upvotes", true, 24);
    accountStore.setState({ currentAccount: { address: "0x2" } as never });
    expect(applyHeldPostActions(data)).toBe(data);
  });

  it("holds a repost and its undo through the real client", async () => {
    let raw = 23;
    const query = gql`
      query {
        post {
          id
          stats {
            reposts
          }
        }
      }
    `;
    const client = new ApolloClient({
      cache: new InMemoryCache(),
      link: heldPostActionsLink.concat(
        new ApolloLink(
          () =>
            new Observable((observer) => {
              observer.next({
                data: {
                  post: {
                    __typename: "Post",
                    id: "p1",
                    stats: { __typename: "PostStats", reposts: raw }
                  }
                }
              });
              observer.complete();
            })
        )
      )
    });
    const refetch = async () =>
      (await client.query({ fetchPolicy: "network-only", query })).data.post
        .stats.reposts;

    expect(await refetch()).toBe(23);
    const store = optimisticShareStatStore.getState();
    store.bumpOptimisticRepost("p1", 23);
    finalizeOptimisticRepostPublish(client.cache, {
      __typename: "Post",
      id: "p1",
      stats: { reposts: 23 }
    } as never);
    expect(await refetch()).toBe(24);

    store.adjustOptimisticRepostDelta("p1", -1, 24);
    finalizeOptimisticRepostUndo(client.cache, "p1");
    raw = 24;
    expect(await refetch()).toBe(23);
  });
});
