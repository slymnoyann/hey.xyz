import type { Operation } from "@apollo/client";
import { describe, expect, it } from "vitest";
import { isSlowSearchOperation, resolveBatchKey } from "./httpLink";

const op = (operationName: string, variables: Record<string, unknown>) =>
  ({
    getContext: () => ({ headers: { "x-test": "1" } }),
    operationName,
    variables
  }) as unknown as Operation;

describe("httpLink batch keys", () => {
  it("flags post full-text and tag searches as slow", () => {
    expect(
      isSlowSearchOperation(
        op("PostsFeedLite", { request: { filter: { searchQuery: "lens" } } })
      )
    ).toBe(true);
    expect(
      isSlowSearchOperation(
        op("PostsFeedLite", {
          request: { filter: { metadata: { tags: { oneOf: ["lens"] } } } }
        })
      )
    ).toBe(true);
    expect(
      isSlowSearchOperation(op("PostsFeedLite", { request: { filter: {} } }))
    ).toBe(false);
    expect(
      isSlowSearchOperation(
        op("Groups", { request: { filter: { searchQuery: "lens" } } })
      )
    ).toBe(false);
  });

  it("gives each slow search its own batch and keeps the rest shared", () => {
    const slowA = op("Posts", { request: { filter: { searchQuery: "a1" } } });
    const slowB = op("Posts", { request: { filter: { searchQuery: "b1" } } });
    const fastA = op("Account", { request: { username: "a" } });
    const fastB = op("Groups", { request: { filter: { searchQuery: "x" } } });

    expect(resolveBatchKey(fastA)).toBe(resolveBatchKey(fastB));
    expect(resolveBatchKey(slowA)).not.toBe(resolveBatchKey(fastA));
    expect(resolveBatchKey(slowA)).not.toBe(resolveBatchKey(slowB));
  });

  it("keeps the badge's notifications away from the page's own reads", () => {
    const badge = op("Notifications", { request: {} });
    const feed = op("PostsFeedLite", { request: { filter: {} } });

    expect(resolveBatchKey(badge)).not.toBe(resolveBatchKey(feed));
  });
});
