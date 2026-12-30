import { describe, expect, it } from "vitest";
import normalizeLooseMarkdownEmphasis from "./normalizeLooseMarkdownEmphasis";

describe("normalizeLooseMarkdownEmphasis", () => {
  it("trims spaces inside bold markers", () => {
    expect(normalizeLooseMarkdownEmphasis("**Congrats fam ** ✨️")).toBe(
      "**Congrats fam** ✨️"
    );
    expect(normalizeLooseMarkdownEmphasis("** bold **")).toBe("**bold**");
    expect(normalizeLooseMarkdownEmphasis("**already tight**")).toBe(
      "**already tight**"
    );
  });

  it("trims spaces inside italic, underscore, and strike markers", () => {
    expect(normalizeLooseMarkdownEmphasis("*hello *")).toBe("*hello*");
    expect(normalizeLooseMarkdownEmphasis("__hello __")).toBe("__hello__");
    expect(normalizeLooseMarkdownEmphasis("_hello _")).toBe("_hello_");
    expect(normalizeLooseMarkdownEmphasis("~~hello ~~")).toBe("~~hello~~");
  });

  it("leaves unrelated asterisks alone", () => {
    expect(normalizeLooseMarkdownEmphasis("2 * 3 = 6")).toBe("2 * 3 = 6");
    expect(normalizeLooseMarkdownEmphasis("****")).toBe("****");
  });
});
