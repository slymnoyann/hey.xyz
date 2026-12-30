import { describe, expect, it } from "vitest";
import {
  breadcrumbListId,
  buildPostBreadcrumbTrail,
  buildSimpleBreadcrumbTrail,
  toBreadcrumbListElement
} from "./buildBreadcrumbTrail";

describe("buildBreadcrumbTrail", () => {
  it("builds Hey → author → post", () => {
    const trail = buildPostBreadcrumbTrail({
      authorLink: "/u/ivan",
      authorName: "ivan",
      canonicalPath: "/posts/abc",
      pageName: "Dinner time"
    });

    expect(trail.map((item) => item.name)).toEqual([
      "Hey",
      "ivan",
      "Dinner time"
    ]);
    expect(trail[1]?.path).toBe("/u/ivan");
    expect(trail[2]?.url).toContain("/posts/abc");
  });

  it("uses the group as the middle crumb when present", () => {
    const trail = buildPostBreadcrumbTrail({
      authorLink: "/u/ivan",
      authorName: "ivan",
      canonicalPath: "/posts/abc",
      groupAddress: "0x1111111111111111111111111111111111111111",
      groupName: "Movies",
      pageName: "Dinner time"
    });

    expect(trail[1]).toMatchObject({
      name: "Movies",
      path: "/g/0x1111111111111111111111111111111111111111"
    });
  });

  it("builds a two-item profile trail", () => {
    expect(buildSimpleBreadcrumbTrail("Ada", "/u/ada")).toEqual([
      expect.objectContaining({ name: "Hey", path: "/" }),
      expect.objectContaining({ name: "Ada", path: "/u/ada" })
    ]);
  });

  it("assigns list ids and positions", () => {
    expect(breadcrumbListId("https://hey.xyz/posts/abc")).toBe(
      "https://hey.xyz/posts/abc#breadcrumb"
    );
    expect(
      toBreadcrumbListElement(buildSimpleBreadcrumbTrail("Ada", "/u/ada")).map(
        (item) => item.position
      )
    ).toEqual([1, 2]);
  });
});
