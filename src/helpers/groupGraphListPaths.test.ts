import { describe, expect, it } from "vitest";
import {
  buildGroupGraphListPath,
  parseGroupGraphListRoute
} from "@/helpers/groupGraphListPaths";

describe("groupGraphListPaths", () => {
  it("parses members and managers routes", () => {
    expect(parseGroupGraphListRoute("/g/0xabc/members")).toEqual({
      address: "0xabc",
      kind: "members"
    });
    expect(parseGroupGraphListRoute("/g/0xabc/managers")).toEqual({
      address: "0xabc",
      kind: "managers"
    });
    expect(parseGroupGraphListRoute("/g/0xabc")).toBeNull();
    expect(parseGroupGraphListRoute("/g/0xabc/settings")).toBeNull();
  });

  it("builds graph list paths", () => {
    expect(buildGroupGraphListPath("0xabc", "members")).toBe(
      "/g/0xabc/members"
    );
    expect(buildGroupGraphListPath("0xabc", "managers")).toBe(
      "/g/0xabc/managers"
    );
  });
});
