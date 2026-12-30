import { describe, expect, it } from "vitest";
import {
  countWrittenStockTokens,
  findContentCashtags,
  findStockCashtags,
  holdTypedCashtag,
  resolveStockCashtag,
  stockCashtagSymbolCandidates
} from "@/helpers/resolveStockCashtag";
import {
  buildTokenizedStockSymbolIndex,
  type TokenizedStockCatalogToken,
  type TokenizedStockSymbolIndex
} from "@/helpers/tokenizedStocks";

const buildToken = (
  symbol: string,
  overrides: Partial<TokenizedStockCatalogToken> = {}
): TokenizedStockCatalogToken => ({
  contractAddress: `0x${symbol.toLowerCase().padEnd(40, "0").slice(0, 40)}`,
  hasPrice: true,
  hasSeries: true,
  iconUrl: null,
  isin: null,
  name: `${symbol} name`,
  symbol,
  ticker: symbol.replace(/c$/, "").toUpperCase(),
  tickerAliases: [],
  ...overrides
});

const buildIndex = (symbols: string[]): TokenizedStockSymbolIndex =>
  new Map(symbols.map((symbol) => [symbol.toUpperCase(), buildToken(symbol)]));

describe("stockCashtagSymbolCandidates", () => {
  it("tries the appended c for a bare ticker", () => {
    expect(stockCashtagSymbolCandidates("NFLX")).toEqual(["NFLX", "NFLXC"]);
  });

  it("tries the stripped form for a cased ticker", () => {
    expect(stockCashtagSymbolCandidates("NFLXc")).toEqual([
      "NFLXC",
      "NFLXCC",
      "NFLX"
    ]);
  });

  it("strips a leading dollar sign and uppercases", () => {
    expect(stockCashtagSymbolCandidates("$aapl")).toEqual(["AAPL", "AAPLC"]);
  });

  it("rejects numeric-only tokens", () => {
    expect(stockCashtagSymbolCandidates("$100")).toEqual([]);
  });
});

describe("resolveStockCashtag", () => {
  const index = buildIndex(["NFLXc", "AAPLc"]);

  it("resolves a bare ticker to the tokenized symbol", () => {
    expect(resolveStockCashtag("NFLX", index)?.symbol).toBe("NFLXc");
  });

  it("resolves a cased ticker", () => {
    expect(resolveStockCashtag("$NFLXc", index)?.symbol).toBe("NFLXc");
  });

  it("resolves a lowercase cashtag", () => {
    expect(resolveStockCashtag("aapl", index)?.symbol).toBe("AAPLc");
  });

  it("returns null for crypto cashtags", () => {
    expect(resolveStockCashtag("ETH", index)).toBeNull();
  });

  it("returns null for unknown cashtags", () => {
    expect(resolveStockCashtag("ZZZZ", index)).toBeNull();
  });

  it("returns null before the catalog has loaded", () => {
    expect(resolveStockCashtag("NFLX", new Map())).toBeNull();
  });

  /**
   * `$GOOG` names Alphabet's Class C, which Coinbase does not list; `GOOGLc` is
   * Class A. The alias on the catalog row is what bridges the two.
   */
  it("resolves a real ticker to a token listed under another class", () => {
    const index = buildTokenizedStockSymbolIndex({
      ranges: ["1D"],
      tokens: [
        buildToken("GOOGLc", {
          name: "Alphabet Inc.",
          ticker: "GOOGL",
          tickerAliases: ["GOOG"]
        })
      ]
    });

    expect(resolveStockCashtag("GOOG", index)?.symbol).toBe("GOOGLc");
    expect(resolveStockCashtag("$GOOG", index)?.symbol).toBe("GOOGLc");
    expect(resolveStockCashtag("GOOGL", index)?.symbol).toBe("GOOGLc");
  });
});

describe("findContentCashtags", () => {
  it("lists distinct cashtags in reading order, uppercased", () => {
    expect(
      findContentCashtags("bought 0.004386 $AMDc and $nvda, then more $amdc")
    ).toEqual(["AMDC", "NVDA"]);
  });

  it("keeps the crypto cashtags: deciding which are stocks is the server's job", () => {
    expect(findContentCashtags("$ETH for $AMDc")).toEqual(["ETH", "AMDC"]);
  });

  it("returns nothing for content without a cashtag", () => {
    expect(findContentCashtags("plain text @user #tag")).toEqual([]);
    expect(findContentCashtags("")).toEqual([]);
  });
});

describe("findStockCashtags", () => {
  const index = buildIndex(["NFLXc", "AAPLc", "TSLAc"]);

  it("finds a resolved cashtag in post content", () => {
    expect(
      findStockCashtags("watching $NFLXc here", index).map((t) => t.symbol)
    ).toEqual(["NFLXc"]);
  });

  it("returns every stock cashtag in the order written", () => {
    expect(
      findStockCashtags("$AAPLc $NFLXc $TSLAc", index).map((t) => t.symbol)
    ).toEqual(["AAPLc", "NFLXc", "TSLAc"]);
  });

  it("has no cap on the number of cards", () => {
    const many = Array.from({ length: 12 }, () => "$AAPLc $NFLXc $TSLAc").join(
      " "
    );

    expect(findStockCashtags(many, index)).toHaveLength(3);
  });

  it("keeps one card per stock when a cashtag repeats", () => {
    expect(
      findStockCashtags("$AAPL $AAPLc $aapl", index).map((t) => t.symbol)
    ).toEqual(["AAPLc"]);
  });

  it("skips crypto cashtags", () => {
    expect(
      findStockCashtags("$ETH then $AAPL then $BTC", index).map((t) => t.symbol)
    ).toEqual(["AAPLc"]);
  });

  it("returns nothing when no cashtag resolves", () => {
    expect(findStockCashtags("$ETH $BTC", index)).toEqual([]);
  });

  it("returns nothing without content", () => {
    expect(findStockCashtags("", index)).toEqual([]);
  });

  it("returns nothing before the catalog has loaded", () => {
    expect(findStockCashtags("$AAPLc", new Map())).toEqual([]);
  });

  it("does not treat a mid-word dollar as a cashtag", () => {
    expect(findStockCashtags("cost$NFLX", index)).toEqual([]);
  });

  /**
   * The cashtag a user types comes through `normalizeCashtagToken`, which
   * lowercases it. The alias has to survive that trip, or the composer would
   * show a card for `$GOOGLc` but not for the `$GOOG` the user typed.
   */
  it("finds a cashtag that resolves through an alias", () => {
    const withAlias = buildTokenizedStockSymbolIndex({
      ranges: ["1D"],
      tokens: [
        buildToken("GOOGLc", {
          name: "Alphabet Inc.",
          ticker: "GOOGL",
          tickerAliases: ["GOOG"]
        })
      ]
    });

    expect(
      findStockCashtags("watching $GOOG here", withAlias).map((t) => t.symbol)
    ).toEqual(["GOOGLc"]);
  });

  it("keeps one card when an alias and its symbol both appear", () => {
    const withAlias = buildTokenizedStockSymbolIndex({
      ranges: ["1D"],
      tokens: [
        buildToken("GOOGLc", {
          name: "Alphabet Inc.",
          ticker: "GOOGL",
          tickerAliases: ["GOOG"]
        })
      ]
    });

    expect(
      findStockCashtags("$GOOG $GOOGLc", withAlias).map((t) => t.symbol)
    ).toEqual(["GOOGLc"]);
  });
});

describe("countWrittenStockTokens", () => {
  it.each([
    ["$AAPLc closed higher", 1],
    ["🟢 $HOODc +12% · $AAOIc +12%\n🔴 $LLYc", 3],
    ["$AAPLc and again $AAPLc", 1],
    ["$Fc, a single letter", 1],
    // Anything that could be something else has to be confirmed first.
    ["$AAPL $ETH $BTC", 0],
    ["$USDc and $USDC", 0],
    ["$aaplc $Aaplc", 0],
    ["priced at $100 or 5$AAPLc", 0],
    ["AAPLc without the sign", 0],
    ["", 0]
  ])("%j names %i", (content, count) => {
    expect(countWrittenStockTokens(content)).toBe(count);
  });
});

describe("holdTypedCashtag", () => {
  it.each([
    // The tag at the end is being typed: not there yet.
    ["$AAPLc and $T", "$AAPLc and", "$AAPLc and "],
    ["$TS", "", ""],
    // After the pause, or with a space behind it, it is written.
    ["$AAPLc and $T", "$AAPLc and $T", "$AAPLc and $T"],
    ["$AAPLc and $TSLAc ", "$AAPLc", "$AAPLc and $TSLAc "],
    // A written tag being changed keeps its card until the next pause.
    ["buy $TSLAc", "buy $TSLA", "buy $TSLA"],
    ["buy $TSL", "buy $TSLA", "buy $TSLA"],
    // Words elsewhere never touch a tag that already stands at the end.
    ["now buy $TSLA", "buy $TSLA", "now buy $TSLA"],
    ["no tag here", "", "no tag here"]
  ])("%j after %j counts as %j", (content, settled, expected) => {
    expect(holdTypedCashtag(content, settled)).toBe(expected);
  });
});
