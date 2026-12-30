import { describe, expect, it } from "vitest";
import {
  isGroupDetailOverlayPath,
  isGroupPagePath,
  isPathForGroupAddress
} from "@/helpers/isGroupPagePath";

const GROUP = "/g/0x1A20433d1C079EF898Ab1e8b541184213aE3B3Fd";

describe("isGroupPagePath", () => {
  it("matches the community profile and graph lists", () => {
    expect(isGroupPagePath(GROUP)).toBe(true);
    expect(isGroupPagePath(`${GROUP}/`)).toBe(true);
    expect(isGroupPagePath(`${GROUP}/members`)).toBe(true);
    expect(isGroupPagePath(`${GROUP}/managers`)).toBe(true);
  });

  it("rejects settings and unrelated routes", () => {
    expect(isGroupPagePath(`${GROUP}/settings`)).toBe(false);
    expect(isGroupPagePath("/")).toBe(false);
    expect(isGroupPagePath("/u/alice")).toBe(false);
  });

  it("matches only the community profile for overlay keep-alive", () => {
    expect(isGroupDetailOverlayPath(GROUP)).toBe(true);
    expect(isGroupDetailOverlayPath(`${GROUP}/`)).toBe(true);
    expect(isGroupDetailOverlayPath(`${GROUP}/members`)).toBe(false);
    expect(isGroupDetailOverlayPath(`${GROUP}/managers`)).toBe(false);
    expect(isGroupDetailOverlayPath(`${GROUP}/settings`)).toBe(false);
  });

  it("matches any path under a community address", () => {
    expect(isPathForGroupAddress(GROUP, GROUP.slice(3))).toBe(true);
    expect(isPathForGroupAddress(`${GROUP}/settings`, GROUP.slice(3))).toBe(
      true
    );
    expect(isPathForGroupAddress("/", GROUP.slice(3))).toBe(false);
    expect(
      isPathForGroupAddress(GROUP, "0x2222222222222222222222222222222222222222")
    ).toBe(false);
  });
});
