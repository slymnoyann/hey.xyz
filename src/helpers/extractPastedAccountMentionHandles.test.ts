import { describe, expect, it } from "vitest";
import { extractAccountMentionTextTokens } from "./extractPastedAccountMentionHandles";

describe("extractAccountMentionTextTokens", () => {
  it("extracts a short handle", () => {
    expect(extractAccountMentionTextTokens("hi @david")).toEqual([
      { index: 3, length: 6, localName: "david" }
    ]);
  });

  it("normalizes mixed-case handles to lowercase", () => {
    expect(extractAccountMentionTextTokens("Founder & CEO @Aave")).toEqual([
      { index: 14, length: 5, localName: "aave" }
    ]);
  });

  it("extracts a namespaced handle", () => {
    expect(extractAccountMentionTextTokens("cc @lens/hey please")).toEqual([
      { index: 3, length: 9, localName: "hey" }
    ]);
  });

  it("does not treat emails as mentions", () => {
    expect(extractAccountMentionTextTokens("user@host.com")).toEqual([]);
  });

  it("extracts multiple handles", () => {
    const tokens = extractAccountMentionTextTokens("@ada and @lens/bob");

    expect(tokens.map((token) => token.localName)).toEqual(["ada", "bob"]);
  });
});
