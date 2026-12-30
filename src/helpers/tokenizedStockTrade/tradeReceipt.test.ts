import { describe, expect, it } from "vitest";
import { htmlFromComposerMarkdown } from "@/helpers/prosekit/markdown";
import { buildStockTradeShareText } from "@/helpers/tokenizedStockTrade/tradeReceipt";

const receipt = {
  cashAmount: 0.5,
  cashSymbol: "USDC",
  side: "buy" as const,
  symbol: "$GMEc",
  tokenAmount: 0.014887,
  unitPriceUsd: 0.5 / 0.014887
};

describe("buildStockTradeShareText", () => {
  it("names the order, both legs and the cost when buying", () => {
    expect(buildStockTradeShareText(receipt)).toBe(
      "I bought 0.014887 $GMEc at $33.59 per share for 0.5 USDC on @lens/hey.\nSee the chart and trade it: https://hey.xyz/stock/GMEc"
    );
  });

  it("says the same about a sale, with the sale price", () => {
    expect(buildStockTradeShareText({ ...receipt, side: "sell" })).toBe(
      "I sold 0.014887 $GMEc at $33.59 per share for 0.5 USDC on @lens/hey.\nSee the chart and trade it: https://hey.xyz/stock/GMEc"
    );
  });

  /**
   * The composer only turns a namespaced handle into a mention atom, and the
   * namespaced form is what the indexer resolves back to the account. Written
   * short, the handle goes out as plain text.
   */
  it("mentions Hey the way the composer recognises it", () => {
    const text = buildStockTradeShareText(receipt);

    expect(text).toContain("@lens/hey");
    expect(text).not.toMatch(/(^|\s)@hey(\.|\s)/);
  });

  /**
   * The same assertion one layer down: the markdown the composer is handed has
   * to come out the other side as a mention node, not as the text `@lens/hey`.
   * This is the check that fails if the mention is ever written short again.
   */
  it("becomes a mention node when the composer hydrates the sentence", () => {
    const html = htmlFromComposerMarkdown(buildStockTradeShareText(receipt));

    expect(html).toContain('data-mention="account"');
    expect(html).toContain('data-value="hey"');
    expect(html).not.toContain("@lens/hey");
  });

  /**
   * The post is read by everyone, so it is written in English whatever language
   * the app is running in — the sentence takes no locale at all.
   */
  it("writes the sentence in English, with English amounts", () => {
    const text = buildStockTradeShareText({
      ...receipt,
      tokenAmount: 1.5,
      unitPriceUsd: 0.5 / 1.5
    });

    expect(text).toBe(
      "I bought 1.5 $GMEc at $0.33 per share for 0.5 USDC on @lens/hey.\nSee the chart and trade it: https://hey.xyz/stock/GMEc"
    );
  });

  it("leaves the price out when there is no price to state", () => {
    expect(buildStockTradeShareText({ ...receipt, unitPriceUsd: null })).toBe(
      "I bought 0.014887 $GMEc for 0.5 USDC on @lens/hey.\nSee the chart and trade it: https://hey.xyz/stock/GMEc"
    );
  });
});
