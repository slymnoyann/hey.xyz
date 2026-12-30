import { describe, expect, it } from "vitest";
import { resolveRouteSkeletonFamily } from "@/helpers/routeSkeletonFamily";

describe("resolveRouteSkeletonFamily", () => {
  it("maps feed-shaped routes", () => {
    for (const path of [
      "/search",
      "/bookmarks",
      "/notifications",
      "/connect",
      "/community",
      "/my-community"
    ]) {
      expect(resolveRouteSkeletonFamily(path)).toBe("feed");
    }
  });

  it("maps follower and member graph lists to the feed family", () => {
    expect(resolveRouteSkeletonFamily("/u/alice/followers")).toBe("feed");
    expect(resolveRouteSkeletonFamily("/account/0xabc/following")).toBe("feed");
    expect(resolveRouteSkeletonFamily("/g/0xabc/members")).toBe("feed");
    expect(resolveRouteSkeletonFamily("/g/0xabc/managers")).toBe("feed");
  });

  it("maps settings pages to the form family", () => {
    expect(resolveRouteSkeletonFamily("/settings")).toBe("form");
    expect(resolveRouteSkeletonFamily("/settings/muted-words")).toBe("form");
    expect(resolveRouteSkeletonFamily("/settings/manager")).toBe("form");
    expect(resolveRouteSkeletonFamily("/g/0xabc/settings")).toBe("form");
    expect(resolveRouteSkeletonFamily("/g/0xabc/settings/rules")).toBe("form");
  });

  it("maps prose pages separately from card stacks", () => {
    expect(resolveRouteSkeletonFamily("/terms")).toBe("prose");
    expect(resolveRouteSkeletonFamily("/privacy")).toBe("prose");
    expect(resolveRouteSkeletonFamily("/guidelines")).toBe("prose");
    expect(resolveRouteSkeletonFamily("/copyright")).toBe("prose");
    expect(resolveRouteSkeletonFamily("/support")).toBe("prose");
    expect(resolveRouteSkeletonFamily("/how-it-works")).toBe("prose");
    expect(resolveRouteSkeletonFamily("/developer")).toBe("prose");
    expect(resolveRouteSkeletonFamily("/bot")).toBe("prose");
    expect(resolveRouteSkeletonFamily("/social-payment")).toBe("prose");

    expect(resolveRouteSkeletonFamily("/wallet")).toBe("cards");
    expect(resolveRouteSkeletonFamily("/stock")).toBe("cards");
    expect(resolveRouteSkeletonFamily("/premium")).toBe("cards");
    expect(resolveRouteSkeletonFamily("/leaderboard")).toBe("cards");
    expect(resolveRouteSkeletonFamily("/social-payment/leaderboard")).toBe(
      "cards"
    );
  });

  it("keeps group settings out of the prose family", () => {
    expect(resolveRouteSkeletonFamily("/g/0xabc/settings")).toBe("form");
    expect(resolveRouteSkeletonFamily("/g/0xabc/settings/monetize")).toBe(
      "form"
    );
  });

  it("treats a settings subroute as form even when it looks like prose", () => {
    expect(resolveRouteSkeletonFamily("/settings/developer")).toBe("form");
    expect(resolveRouteSkeletonFamily("/developer")).toBe("prose");
  });

  it("ignores a trailing slash", () => {
    expect(resolveRouteSkeletonFamily("/terms/")).toBe("prose");
    expect(resolveRouteSkeletonFamily("/wallet/")).toBe("cards");
    expect(resolveRouteSkeletonFamily("/settings/")).toBe("form");
  });

  it("falls back to the neutral card stack for unknown paths", () => {
    expect(resolveRouteSkeletonFamily("/")).toBe("cards");
    expect(resolveRouteSkeletonFamily("/does-not-exist")).toBe("cards");
    expect(resolveRouteSkeletonFamily("")).toBe("cards");
  });
});
