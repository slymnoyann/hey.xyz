import { describe, expect, it } from "vitest";
import { formatDocumentTitle } from "@/helpers/formatDocumentTitle";

describe("formatDocumentTitle", () => {
  it("uses one {Page} · Hey pattern", () => {
    expect(formatDocumentTitle("Wallet")).toBe("Wallet · Hey");
    expect(formatDocumentTitle("Author earnings leaderboard • Hey")).toBe(
      "Author earnings leaderboard · Hey"
    );
    expect(formatDocumentTitle("Hey News (@heynews) on Hey")).toBe(
      "Hey News (@heynews) · Hey"
    );
    expect(formatDocumentTitle("Hey - Decentralized Social Media")).toBe(
      "Home · Hey"
    );
  });

  it("does not repeat the brand for a post by the @hey account", () => {
    expect(formatDocumentTitle("ETFs are live on Hey. · Hey | Hey")).toBe(
      "ETFs are live on Hey. · Hey"
    );
    expect(formatDocumentTitle("Big news · Hey News | Hey")).toBe(
      "Big news · Hey News · Hey"
    );
  });

  it("never shows a translation key", () => {
    expect(formatDocumentTitle("common.meta.defaultTitle")).toBe("Hey");
    expect(formatDocumentTitle("hey.xyz")).toBe("hey.xyz · Hey");
  });
});
