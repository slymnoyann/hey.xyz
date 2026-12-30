import { describe, expect, it } from "vitest";
import { resolveDefaultSearchTab } from "@/helpers/resolveDefaultSearchTab";

describe("resolveDefaultSearchTab", () => {
  it("defaults topic queries to posts when type is missing", () => {
    expect(resolveDefaultSearchTab("#robot")).toBe("posts");
    expect(resolveDefaultSearchTab("$BASE")).toBe("posts");
  });

  it("keeps an explicit tab even for hashtag and cashtag queries", () => {
    expect(resolveDefaultSearchTab("#robot", "accounts")).toBe("accounts");
    expect(resolveDefaultSearchTab("$BASE", "groups")).toBe("groups");
  });

  it("keeps an explicit tab for free-text queries", () => {
    expect(resolveDefaultSearchTab("base", "groups")).toBe("groups");
    expect(resolveDefaultSearchTab("base", "posts")).toBe("posts");
  });

  it("defaults to accounts without an explicit tab", () => {
    expect(resolveDefaultSearchTab("base")).toBe("accounts");
  });
});
