import { readFileSync, writeFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import TokenizedStockEmbed from "@/components/Shared/TokenizedStock";
import type { TokenizedStockCatalogToken } from "@/helpers/tokenizedStocks";

/**
 * The server puts the card's outline into the first HTML of a post, from two
 * files PHP reads. They are React's own markup, or the page would jump when the
 * app takes over. After a change to the outline:
 *
 *   UPDATE_SERVER_OUTLINE=1 ./node_modules/.bin/vitest run serverOutline
 */
const token = (symbol: string): TokenizedStockCatalogToken => ({
  contractAddress: `0x${symbol}`,
  hasPrice: true,
  hasSeries: true,
  iconUrl: null,
  isin: null,
  name: symbol,
  price: 1,
  symbol,
  ticker: symbol,
  tickerAliases: []
});

const OUTLINES = [
  { file: "serverViewStockSkeleton.html", tokens: [token("A")] },
  {
    file: "serverViewStockTabsSkeleton.html",
    tokens: [token("A"), token("B")]
  }
];

describe("the server's outline of the stock card", () => {
  for (const { file, tokens } of OUTLINES) {
    it(`${file} is what React draws first`, () => {
      const url = new URL(`../../../../public/og/${file}`, import.meta.url);
      const markup = renderToStaticMarkup(
        <TokenizedStockEmbed tokens={tokens} />
      );

      if (process.env.UPDATE_SERVER_OUTLINE === "1") {
        writeFileSync(url, `${markup}\n`);
      }

      expect(readFileSync(url, "utf8").trim()).toBe(markup);
    });
  }
});
