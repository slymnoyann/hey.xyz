import type { NormalizedCacheObject } from "@apollo/client";
import { describe, expect, it } from "vitest";
import { dropHollowTimelineConnections } from "@/indexer/apollo/persistCache";

describe("dropHollowTimelineConnections", () => {
  it("drops a Following connection whose rows have no post", () => {
    const cache = {
      ROOT_QUERY: {
        "accountStats:{}": { __typename: "AccountStats" },
        'timeline:{"request":{"account":"0xabc"}}': {
          __typename: "PaginatedTimelineResult",
          items: [{}, {}]
        }
      }
    } as unknown as NormalizedCacheObject;

    const next = dropHollowTimelineConnections(cache);
    const root = next.ROOT_QUERY as Record<string, unknown>;

    expect(root['timeline:{"request":{"account":"0xabc"}}']).toBeUndefined();
    expect(root["accountStats:{}"]).toEqual({ __typename: "AccountStats" });
  });

  it("keeps a connection that still points at posts", () => {
    const cache = {
      ROOT_QUERY: {
        "timeline:ok": {
          items: [{ __ref: "TimelineItem:1" }]
        }
      }
    } as unknown as NormalizedCacheObject;

    expect(dropHollowTimelineConnections(cache)).toBe(cache);
  });
});
