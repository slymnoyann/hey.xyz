import { describe, expect, it } from "vitest";
import {
  buildPostContentTitle,
  buildPostDocumentTitle,
  buildPostShareTitle,
  POST_OG_TITLE_MAX
} from "@/helpers/buildPostDocumentTitle";

describe("buildPostShareTitle", () => {
  it("formats like X: Name (@handle) on Hey", () => {
    expect(buildPostShareTitle({ name: "Hey News", username: "heynews" })).toBe(
      "Hey News (@heynews) on Hey"
    );
  });

  it("strips a leading @ from the username", () => {
    expect(
      buildPostShareTitle({ name: "Hey News", username: "@heynews" })
    ).toBe("Hey News (@heynews) on Hey");
  });

  it("stays within 60 characters", () => {
    const title = buildPostShareTitle({
      name: "A Very Long Display Name That Should Be Truncated For Open Graph",
      username: "verylonghandle"
    });

    expect(title.length).toBeLessThanOrEqual(POST_OG_TITLE_MAX);
    expect(title.endsWith(" (@verylonghandle) on Hey")).toBe(true);
  });
});

describe("buildPostContentTitle", () => {
  it("puts topic/content first like Reddit: text · Name | Hey", () => {
    expect(
      buildPostContentTitle({
        content: "Lens v3 is live",
        name: "Hey News",
        username: "heynews"
      })
    ).toBe("Lens v3 is live · Hey News | Hey");
  });

  it("collapses whitespace and cuts at a word within 60 characters", () => {
    const title = buildPostContentTitle({
      content:
        "Bitcoin rallies past one hundred thousand dollars\n\nas markets react to the news today",
      name: "Hey News",
      username: "heynews"
    });

    expect(title).toBe(
      "Bitcoin rallies past one hundred thousand… · Hey News | Hey"
    );
    expect(title?.length).toBeLessThanOrEqual(POST_OG_TITLE_MAX);
  });

  it("shortens a long display name so the post keeps the line", () => {
    const title = buildPostContentTitle({
      content: "A short note about the weekend plans",
      name: "A Very Long Display Name That Should Be Truncated",
      username: "verylonghandle"
    });

    expect(title?.length).toBeLessThanOrEqual(POST_OG_TITLE_MAX);
    expect(title?.startsWith("A short note")).toBe(true);
    expect(title).toContain("| Hey");
  });

  it("returns null when there is nothing to quote", () => {
    expect(
      buildPostContentTitle({
        content: "  \n ",
        name: "Alice",
        username: "alice"
      })
    ).toBeNull();
    expect(
      buildPostContentTitle({ name: "Alice", username: "alice" })
    ).toBeNull();
  });
});

describe("buildPostDocumentTitle", () => {
  it("puts post text first when it has text", () => {
    expect(
      buildPostDocumentTitle({
        content: "gm frens",
        fallbackTitle: "Post by alice • Hey",
        name: "Alice",
        username: "alice"
      })
    ).toBe("gm frens · Alice | Hey");
  });

  it("uses the share title when the post has no text", () => {
    expect(
      buildPostDocumentTitle({
        fallbackTitle: "Post by alice • Hey",
        name: "Alice",
        username: "alice"
      })
    ).toBe("Alice (@alice) on Hey");
  });

  it("falls back to the handle when the name is empty", () => {
    expect(
      buildPostDocumentTitle({
        fallbackTitle: "Post by alice • Hey",
        username: "alice"
      })
    ).toBe("alice (@alice) on Hey");
  });
});
