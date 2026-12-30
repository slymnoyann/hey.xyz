import { describe, expect, it } from "vitest";
import { isRedundantLinkPreviewDescription } from "@/helpers/isRedundantLinkPreviewDescription";

describe("isRedundantLinkPreviewDescription", () => {
  it("treats identical title and description as redundant", () => {
    expect(
      isRedundantLinkPreviewDescription(
        "UK Set to Impose Sanctions",
        "UK Set to Impose Sanctions"
      )
    ).toBe(true);
  });

  it("treats a description that starts with the title as redundant", () => {
    expect(
      isRedundantLinkPreviewDescription(
        "UK Set to Impose Sanctions on Israeli Settlements in West Bank http…",
        "UK Set to Impose Sanctions on Israeli Settlements in West Bank https://www.nytimes.com/2026/09/08/world/europe/uk-sanctions.html"
      )
    ).toBe(true);
  });

  it("keeps a distinct post body", () => {
    expect(
      isRedundantLinkPreviewDescription(
        "Hey News (@heynews) on Hey",
        "📰 UK Set to Impose Sanctions on Israeli Settlements in West Bank"
      )
    ).toBe(false);
  });
});
