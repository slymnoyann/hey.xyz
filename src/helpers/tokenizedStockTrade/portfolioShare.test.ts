import { describe, expect, it } from "vitest";
import { htmlFromComposerMarkdown } from "@/helpers/prosekit/markdown";
import {
  buildStockPnlShareText,
  buildStockPortfolioShareText,
  spokenCompanyName
} from "@/helpers/tokenizedStockTrade/portfolioShare";

const holding = (name: string, valueUsd: number | null) => ({
  balance: 1_000_000n,
  decimals: 6,
  name,
  price: valueUsd
});

describe("spokenCompanyName", () => {
  it.each([
    ["Alphabet Inc.", "Alphabet"],
    ["Robinhood Markets, Inc.", "Robinhood Markets"],
    ["The Coca-Cola Company", "Coca-Cola"],
    ["Eli Lilly & Co", "Eli Lilly"],
    ["NVIDIA Corporation", "NVIDIA"],
    ["iShares Silver Trust", "iShares Silver Trust"],
    ["PayPal Holdings, Inc.", "PayPal"],
    ["Berkshire Hathaway Inc. Class B", "Berkshire Hathaway"],
    ["Costco", "Costco"]
  ])("reads %s as %s", (name, spoken) => {
    expect(spokenCompanyName(name)).toBe(spoken);
  });
});

describe("buildStockPortfolioShareText", () => {
  it("names the biggest companies by share, with no dollar figure", () => {
    expect(
      buildStockPortfolioShareText([
        holding("Robinhood Markets, Inc.", 10),
        holding("Meta Platforms Inc.", 50),
        holding("The Coca-Cola Company", 4.5),
        holding("Alphabet Inc.", 35.5)
      ])
    ).toBe(
      "I own 4 tokenized stocks on Base. My biggest holdings are Meta Platforms (50%), Alphabet (36%) and Robinhood Markets (10%).\nBuild your own portfolio on Hey: https://hey.xyz/stock"
    );
  });

  it("lists a small portfolio in full", () => {
    expect(
      buildStockPortfolioShareText([
        holding("Meta Platforms Inc.", 75),
        holding("The Coca-Cola Company", 25)
      ])
    ).toContain(
      "I own 2 tokenized stocks on Base: Meta Platforms (75%) and Coca-Cola (25%).\n"
    );
  });

  it("reads naturally with one position, or with none priced", () => {
    expect(buildStockPortfolioShareText([holding("Apple Inc.", 10)])).toContain(
      "I own tokenized Apple stock on Base."
    );
    expect(
      buildStockPortfolioShareText([
        holding("Apple Inc.", null),
        holding("The Coca-Cola Company", null)
      ])
    ).toContain("I own 2 tokenized stocks on Base.\n");
  });

  it("hydrates the stock URL as the full https link", () => {
    expect(
      htmlFromComposerMarkdown(
        buildStockPortfolioShareText([holding("Apple Inc.", 10)])
      )
    ).toContain('<a href="https://hey.xyz/stock">https://hey.xyz/stock</a>');
  });
});

describe("buildStockPnlShareText", () => {
  const source = {
    best: { name: "AppLovin Corporation", percent: 115.18 },
    netUsd: 8.19,
    returnPercent: 1.61
  };

  it("leads with the return and the best performer", () => {
    expect(buildStockPnlShareText(source, true)).toBe(
      "I'm up 1.61% (+$8.19) on tokenized stocks. Best performer: AppLovin, +115%.\nTrade stocks on Hey: https://hey.xyz/stock"
    );
  });

  it("never prints a dollar figure when amounts are hidden", () => {
    for (const returnPercent of [1.61, null]) {
      expect(
        buildStockPnlShareText({ ...source, returnPercent }, false)
      ).not.toMatch(/\$\d/);
    }
  });

  it("states a loss as a loss and skips a losing best performer", () => {
    expect(
      buildStockPnlShareText(
        {
          best: { name: "The Coca-Cola Company", percent: -2 },
          netUsd: -4.1,
          returnPercent: -3.2
        },
        true
      )
    ).toContain("I'm down 3.20% (−$4.10) on tokenized stocks.\n");
  });
});
