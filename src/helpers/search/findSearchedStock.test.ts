import { describe, expect, it } from "vitest";
import { findSearchedStock } from "@/helpers/search/findSearchedStock";

const stock = (ticker: string, name: string, liquidityUsd = 0) => ({
  liquidityUsd,
  name,
  symbol: `${ticker}c`,
  ticker
});

const TOKENS = [
  stock("APP", "AppLovin Corporation", 90),
  stock("AAPL", "Apple Inc.", 500),
  stock("AMAT", "Applied Materials, Inc.", 80),
  stock("T", "AT&T Inc.", 10),
  stock("TSLA", "Tesla, Inc.", 400),
  stock("COST", "Costco Wholesale Corporation", 70),
  stock("COIN", "Coinbase Global, Inc.", 300)
];

const find = (query: string) => findSearchedStock(TOKENS, query)?.ticker;

describe("findSearchedStock", () => {
  it("knows a ticker however it is written", () => {
    expect(["tsla", "TSLA", " $tsla ", "TSLAc"].map(find)).toEqual([
      "TSLA",
      "TSLA",
      "TSLA",
      "TSLA"
    ]);
  });

  it("finds the company by the name people say", () => {
    expect(find("apple")).toBe("AAPL");
    expect(find("Tesl")).toBe("TSLA");
  });

  it("prefers the ticker, then the most traded of the same beginning", () => {
    expect(find("app")).toBe("APP");
    expect(find("appl")).toBe("AAPL");
    expect(find("co")).toBeUndefined();
    expect(find("coi")).toBe("COIN");
  });

  it("takes one letter for a stock only as a cashtag", () => {
    expect(find("t")).toBeUndefined();
    expect(find("$t")).toBe("T");
  });

  it("never reads a company's name out of a cashtag", () => {
    expect(find("$apple")).toBeUndefined();
  });

  it("finds nothing in ordinary words or an empty list", () => {
    expect(find("hello world")).toBeUndefined();
    expect(find("")).toBeUndefined();
    expect(findSearchedStock([], "apple")).toBeNull();
  });
});
