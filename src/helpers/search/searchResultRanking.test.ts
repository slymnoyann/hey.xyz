import { beforeAll, describe, expect, it } from "vitest";
import {
  findCatalogGroupAddresses,
  foldSearchText,
  rankByNameMatch,
  refinePreviousResults,
  scoreNameMatch
} from "@/helpers/search/searchResultRanking";
import { loadSuggestedGroupCopy } from "@/i18n/suggestedGroupCatalog";

const CRYPTO = "0xec49ec8ba687d3bc20930466fb0943d60f63fb4f";
const PHOTOGRAPHY = "0x1a20433d1c079ef898ab1e8b541184213ae3b3fd";

describe("foldSearchText", () => {
  it("ignores case, accents and the dotless i", () => {
    expect(foldSearchText("Fotoğraf", "tr")).toBe("fotograf");
    expect(foldSearchText("KIRMIZI", "tr")).toBe("kirmizi");
  });
});

describe("scoreNameMatch", () => {
  it("orders exact, prefix, word start and contains", () => {
    expect(scoreNameMatch("crypto", "crypto")).toBe(4);
    expect(scoreNameMatch("crypto news", "crypto")).toBe(3);
    expect(scoreNameMatch("daily crypto", "crypto")).toBe(2);
    expect(scoreNameMatch("cryptocurrency", "rypto")).toBe(1);
    expect(scoreNameMatch("bitcoin", "crypto")).toBe(0);
  });
});

describe("rankByNameMatch", () => {
  it("moves better name matches up and keeps server order within a tier", () => {
    const items = [
      { name: "Defi talk" },
      { name: "daily crypto" },
      { name: "Crypto" },
      { name: "other daily crypto" }
    ];

    expect(
      rankByNameMatch(items, "crypto", (item) => [item.name]).map(
        (item) => item.name
      )
    ).toEqual(["Crypto", "daily crypto", "other daily crypto", "Defi talk"]);
  });

  it("puts the app's own first among names that match as well", () => {
    const items = [
      { name: "Crypto", own: false },
      { name: "daily crypto", own: true },
      { name: "crypto", own: true }
    ];

    expect(
      rankByNameMatch(
        items,
        "crypto",
        (item) => [item.name],
        "en",
        (item) => item.own
      ).map((item) => [item.name, item.own])
    ).toEqual([
      ["crypto", true],
      ["Crypto", false],
      ["daily crypto", true]
    ]);
  });
});

describe("findCatalogGroupAddresses", () => {
  beforeAll(() => loadSuggestedGroupCopy("tr"));

  it("finds catalog communities by their localized name", () => {
    expect(findCatalogGroupAddresses("kripto", "tr")).toContain(CRYPTO);
    expect(findCatalogGroupAddresses("fotograf", "tr")).toContain(PHOTOGRAPHY);
  });

  it("still finds them by the English name", () => {
    expect(findCatalogGroupAddresses("crypto", "tr")).toContain(CRYPTO);
  });

  it("needs three letters", () => {
    expect(findCatalogGroupAddresses("kr", "tr")).toEqual([]);
  });
});

describe("refinePreviousResults", () => {
  it("keeps the previous rows that still match the longer query", () => {
    const previous = [{ name: "cryptoking" }, { name: "crane" }];

    expect(
      refinePreviousResults(previous, "cry", (item) => [item.name])
    ).toEqual([{ name: "cryptoking" }]);
  });
});
