import { describe, expect, it } from "vitest";
import { assignGroupSlugs, slugifyGroupName } from "../../script/groupSlug.mjs";
import {
  getGroupPath,
  readGroupPathSegment,
  registerGroupSlug,
  resolveGroupSegment
} from "./groupSlugs";
import {
  isGroupDetailOverlayPath,
  isPathForGroupAddress
} from "./isGroupPagePath";

const CRYPTO = "0xec49ec8ba687d3bc20930466fb0943d60f63fb4f";
const OTHER = "0x1012000000000000000000000000000000000012";

describe("slugifyGroupName", () => {
  it("turns names into readable segments", () => {
    expect(slugifyGroupName("Crypto")).toBe("crypto");
    expect(slugifyGroupName("AI Agents OS | MCP")).toBe("ai-agents-os-mcp");
    expect(slugifyGroupName("İstanbul Yazılım")).toBe("istanbul-yazilim");
  });

  it("gives no slug when nothing readable is left", () => {
    expect(slugifyGroupName("100")).toBeNull();
    expect(slugifyGroupName("日本語")).toBeNull();
    expect(slugifyGroupName(CRYPTO)).toBeNull();
  });
});

describe("assignGroupSlugs", () => {
  it("gives a shared name to the community with the most members", () => {
    const slugs = assignGroupSlugs({}, [
      { address: OTHER, members: 3, name: "Crypto", timestamp: "2025-01-01" },
      { address: CRYPTO, members: 553, name: "Crypto", timestamp: "2025-06-01" }
    ]);
    expect(slugs.crypto).toBe(CRYPTO);
  });

  it("never moves a slug that was already given", () => {
    const slugs = assignGroupSlugs({ crypto: OTHER }, [
      { address: CRYPTO, members: 553, name: "Crypto", timestamp: "2025-06-01" }
    ]);
    expect(slugs.crypto).toBe(OTHER);
  });
});

describe("group slug routing", () => {
  registerGroupSlug("crypto", CRYPTO);

  it("resolves a slug or an address segment to the address", () => {
    expect(resolveGroupSegment("crypto")).toBe(CRYPTO);
    expect(resolveGroupSegment(CRYPTO)).toBe(CRYPTO);
    expect(resolveGroupSegment("unknown-community")).toBeNull();
    expect(readGroupPathSegment("/g/crypto/members")).toBe("crypto");
  });

  it("links to the slug when one is known", () => {
    expect(getGroupPath(CRYPTO)).toBe("/g/crypto");
    expect(getGroupPath(CRYPTO, "/members")).toBe("/g/crypto/members");
    expect(getGroupPath(OTHER)).toBe(`/g/${OTHER}`);
  });

  it("treats slug paths as community pages", () => {
    expect(isGroupDetailOverlayPath("/g/crypto")).toBe(true);
    expect(isPathForGroupAddress("/g/crypto/members", CRYPTO)).toBe(true);
    expect(isPathForGroupAddress(`/g/${CRYPTO}`, CRYPTO)).toBe(true);
  });
});
