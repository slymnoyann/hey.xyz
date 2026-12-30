import {
  normalizeCatalogPayload,
  normalizeStockRange,
  type StockRange,
  type TokenizedStock,
  type TokenizedStockCatalogToken
} from "@/helpers/tokenizedStocks";

export interface StockBootstrap {
  range: StockRange;
  /** The default range's detail, or null when the server had none stored. */
  stock: TokenizedStock | null;
  token: TokenizedStockCatalogToken;
}

interface RawStockBootstrap {
  range?: string;
  stock?: TokenizedStock | null;
  symbol?: string;
  token?: TokenizedStockCatalogToken;
}

let parsed: RawStockBootstrap | null | undefined;

/**
 * The stock page's first-paint data, embedded by `public/og/appRoute.php` as
 * `#__HEY_STOCK_BOOTSTRAP__`: the token's catalog row and, when the server had
 * it stored, the default range's price and chart. With it the page draws the
 * card and chart without waiting on the 34 KB catalog or a detail request.
 *
 * Only the page the HTML was served for may use it: after a client-side
 * navigation to another symbol the element still holds the first one, so the
 * symbol is checked on every read.
 */
export const readStockBootstrap = (symbol: string): StockBootstrap | null => {
  if (typeof document === "undefined" || !symbol) {
    return null;
  }

  if (parsed === undefined) {
    parsed = null;
    const node = document.getElementById("__HEY_STOCK_BOOTSTRAP__");

    if (node instanceof HTMLScriptElement && node.textContent?.trim()) {
      try {
        parsed = JSON.parse(node.textContent) as RawStockBootstrap;
      } catch {
        parsed = null;
      }
    }
  }

  if (
    !parsed?.token ||
    !parsed.symbol ||
    parsed.symbol.toUpperCase() !== symbol.replace(/^\$/, "").toUpperCase()
  ) {
    return null;
  }

  const token =
    normalizeCatalogPayload({ ranges: [], tokens: [parsed.token] })
      ?.tokens[0] ?? null;

  if (!token) {
    return null;
  }

  return {
    range: normalizeStockRange(parsed.range),
    stock: parsed.stock ?? null,
    token
  };
};

/** Test hook: forget the parsed element. */
export const resetStockBootstrapForTests = (): void => {
  parsed = undefined;
};
