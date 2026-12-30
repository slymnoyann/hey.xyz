import { describe, expect, it } from "vitest";
import { analyticsPage } from "./analyticsPage";
import { communityActivity } from "./communityActivity";
import { interestOptions, normalizeInterests } from "./communityInterests";
import { guestReturnPath } from "./guestAuthIntent";

describe("Public discovery", () => {
  it("restores only local destinations with no automatic action", () => {
    const groupAddress = `0x${"a".repeat(40)}`;
    expect(guestReturnPath({ action: "join", groupAddress })).toBe(
      `/g/${groupAddress}`
    );
    expect(
      guestReturnPath({ action: "join", groupAddress: "//example.org" })
    ).toBeNull();
    expect(
      guestReturnPath({ action: "comment", postId: "123", postSlug: "abc" })
    ).toBe("/posts/abc#comment");
    expect(guestReturnPath({ action: "tip", postId: "../other" })).toBeNull();
    expect(guestReturnPath({ action: "like", postId: "123" })).toBeNull();
  });
  it("keeps only three known interests", () => {
    const options = interestOptions.slice(0, 4);
    expect(normalizeInterests(["bad", options[0], ...options])).toEqual(
      options.slice(0, 3)
    );
  });
  it("labels an incomplete sample and counts authors once", () => {
    const now = Date.parse("2026-12-19T01:00:00Z");
    const events = ["alice", "Alice", "bob"].map((address) => ({
      author: { address },
      timestamp: new Date(now).toISOString()
    }));
    expect(communityActivity(events, true, now)).toEqual({
      authors: 2,
      latest: now,
      partial: true
    });
    expect(
      communityActivity([...events, { timestamp: "2026-11-30" }], true, now)
        .partial
    ).toBe(false);
  });
  it("allows analytics tab names but no text, addresses or links", () => {
    expect(analyticsPage("/search", "?type=groups&q=private")).toBe(
      "/search?type=groups"
    );
    expect(analyticsPage("/search", "?type=secret")).toBe("/search");
    expect(analyticsPage("/topic/secret", "")).toBe("/topic/item");
    expect(analyticsPage("/@alice", "?ref=123")).toBe("/other");
  });
});
