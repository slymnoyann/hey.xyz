import { describe, expect, it } from "vitest";
import { resolveIndexedPublicationSlug } from "@/helpers/publish/resolveIndexedPublicationSlug";

describe("resolveIndexedPublicationSlug", () => {
  it("returns a string slug when present", () => {
    expect(resolveIndexedPublicationSlug({ slug: "1sys2example0000002" })).toBe(
      "1sys2example0000002"
    );
  });

  it("returns null when slug is missing or empty", () => {
    expect(resolveIndexedPublicationSlug({})).toBeNull();
    expect(resolveIndexedPublicationSlug({ slug: "" })).toBeNull();
    expect(resolveIndexedPublicationSlug({ slug: null })).toBeNull();
  });
});
