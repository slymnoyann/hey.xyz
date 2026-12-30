import { describe, expect, it } from "vitest";
import {
  extractHashtagsFromContent,
  extractHashtagsFromContentUnlimited,
  extractTopicTagsFromContent,
  normalizeCashtagToken,
  normalizeHashtagToken,
  resolvePostSeoKeywords,
  resolveSearchTopicToken
} from "@/helpers/extractHashtagsFromContent";

describe("normalizeHashtagToken", () => {
  it("strips hash and lowercases", () => {
    expect(normalizeHashtagToken("#Robot")).toBe("robot");
  });

  it("rejects group address hashes", () => {
    expect(
      normalizeHashtagToken("#0x1111111111111111111111111111111111111111")
    ).toBeNull();
  });
});

describe("normalizeCashtagToken", () => {
  it("strips dollar and lowercases", () => {
    expect(normalizeCashtagToken("$BASE")).toBe("base");
  });

  it("rejects numeric amounts", () => {
    expect(normalizeCashtagToken("$100")).toBeNull();
  });
});

describe("extractHashtagsFromContent", () => {
  it("extracts unique hashtags in order", () => {
    expect(extractHashtagsFromContent("Hello #Robot and #ai #robot")).toEqual([
      "robot",
      "ai"
    ]);
  });

  it("extracts hashtags glued to punctuation", () => {
    expect(
      extractHashtagsFromContent("anlatıyor.#CaptivatingAura #silentlanguage")
    ).toEqual(["captivatingaura", "silentlanguage"]);
  });

  it("does not treat mid-word hashes as hashtags", () => {
    expect(extractHashtagsFromContent("hello#notatag")).toEqual([]);
  });

  it("ignores group address hashes", () => {
    expect(
      extractHashtagsFromContent(
        "join #0x1111111111111111111111111111111111111111 #hello"
      )
    ).toEqual(["hello"]);
  });
});

describe("extractHashtagsFromContentUnlimited", () => {
  it("keeps more than the metadata tag cap", () => {
    const content = Array.from(
      { length: 12 },
      (_, index) => `#tag${index}`
    ).join(" ");

    expect(extractHashtagsFromContent(content)).toHaveLength(10);
    expect(extractHashtagsFromContentUnlimited(content)).toHaveLength(12);
  });
});

describe("extractTopicTagsFromContent", () => {
  it("merges hashtags and cashtags", () => {
    expect(extractTopicTagsFromContent("Buy $BASE and #defi $base")).toEqual([
      "defi",
      "base"
    ]);
  });
});

describe("resolveSearchTopicToken", () => {
  it("resolves a single hashtag query", () => {
    expect(resolveSearchTopicToken("#robot")).toBe("robot");
  });

  it("resolves a single cashtag query", () => {
    expect(resolveSearchTopicToken("$BASE")).toBe("base");
  });

  it("ignores free-text queries", () => {
    expect(resolveSearchTopicToken("robot")).toBeNull();
    expect(resolveSearchTopicToken("#robot news")).toBeNull();
    expect(resolveSearchTopicToken("$BASE moon")).toBeNull();
  });
});

describe("resolvePostSeoKeywords", () => {
  it("merges metadata tags with content hashtags and cashtags", () => {
    expect(
      resolvePostSeoKeywords(
        ["Lens", "0x1111111111111111111111111111111111111111"],
        "Hello #Robot and $BASE"
      )
    ).toEqual(["lens", "robot", "base"]);
  });

  it("caps at ten unique tags", () => {
    const metadata = Array.from({ length: 8 }, (_, index) => `tag${index}`);
    expect(
      resolvePostSeoKeywords(metadata, "#alpha #beta #gamma")
    ).toHaveLength(10);
  });
});
