import { describe, expect, it } from "vitest";
import {
  buildAccountGraphListPath,
  isProfileRoutePathname,
  parseAccountGraphListRoute,
  parseProfileRouteParams
} from "@/helpers/accountMatchesProfileRoute";

describe("accountMatchesProfileRoute", () => {
  it("parses exact profile paths only", () => {
    expect(parseProfileRouteParams("/u/alice")).toEqual({ username: "alice" });
    expect(parseProfileRouteParams("/account/0x123")).toEqual({
      address: "0x123"
    });
    expect(parseProfileRouteParams("/u/alice/followers")).toBeNull();
    expect(parseProfileRouteParams("/u/alice/following")).toBeNull();
  });

  it("treats nested graph routes as non-profile", () => {
    expect(isProfileRoutePathname("/u/alice")).toBe(true);
    expect(isProfileRoutePathname("/u/alice/followers")).toBe(false);
    expect(isProfileRoutePathname("/account/0x123/following")).toBe(false);
  });

  it("parses followers/following graph routes", () => {
    expect(parseAccountGraphListRoute("/u/robert/following")).toEqual({
      kind: "following",
      username: "robert"
    });
    expect(parseAccountGraphListRoute("/u/robert/followers")).toEqual({
      kind: "followers",
      username: "robert"
    });
    expect(parseAccountGraphListRoute("/account/0xabc/followers")).toEqual({
      address: "0xabc",
      kind: "followers"
    });
  });

  it("builds graph list paths from account links", () => {
    expect(buildAccountGraphListPath("/u/robert", "following")).toBe(
      "/u/robert/following"
    );
    expect(buildAccountGraphListPath("/account/0x1/", "followers")).toBe(
      "/account/0x1/followers"
    );
  });
});
