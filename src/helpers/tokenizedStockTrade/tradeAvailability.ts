import type { TranslationKey } from "@/i18n/createTranslator";

/**
 * Whether a stock row can offer an in-app trade right now.
 *
 * `awaitingPrice` is the state the card shows for a token Coinbase has published
 * no price for yet: the buttons stay on screen but inert, and the next catalog
 * or detail response that carries a price flips them to `available` on its own,
 * with no client change needed.
 *
 * `unavailable` is a build condition rather than a market one. Quoting goes
 * through the `relay-trade` proxy, so a build with no proxy configured has
 * nothing to price a trade against and the buttons stay inert. There is no
 * longer a per-token lock: a token used to be gated on Hey's own router finding
 * a pool deep enough for it, and Relay routes across venues instead, so a ticker
 * with no pool of its own still quotes.
 *
 * `transferPaused` is the token contract itself refusing: Coinbase has paused
 * TRANSFER (B20 `PausableFeature` 0), so every swap leg would revert after the
 * user had signed. It outranks the other locks, since a price arriving or the
 * proxy being configured would change nothing.
 */
export type StockTradeAvailability =
  | "available"
  | "awaitingPrice"
  | "transferPaused"
  | "unavailable";

interface ResolveStockTradeAvailabilityOptions {
  /** Whether the Relay quote proxy is configured for this build. */
  canQuote: boolean;
  /** The price payload carried a NAV for this token. */
  hasPrice: boolean;
  /** TRANSFER is paused on the token contract. */
  transferPaused?: boolean;
}

export const resolveStockTradeAvailability = ({
  canQuote,
  hasPrice,
  transferPaused = false
}: ResolveStockTradeAvailabilityOptions): StockTradeAvailability => {
  if (transferPaused) {
    return "transferPaused";
  }

  if (!hasPrice) {
    return "awaitingPrice";
  }

  return canQuote ? "available" : "unavailable";
};

/**
 * Why a row cannot trade, in two lengths: `long` is the sentence a card prints
 * under its buttons, `short` is the inline caption a dense wallet row has room
 * for. Both live next to the state machine so no surface can explain the same
 * lock differently.
 */
export const STOCK_TRADE_LOCK_HINT_KEYS: Record<
  Exclude<StockTradeAvailability, "available">,
  { long: TranslationKey; short: TranslationKey }
> = {
  awaitingPrice: {
    long: "tokenizedStock.trade.waitingForPrice",
    short: "tokenizedStock.trade.noPriceShort"
  },
  transferPaused: {
    long: "tokenizedStock.trade.transfersPaused",
    short: "tokenizedStock.trade.transfersPausedShort"
  },
  unavailable: {
    long: "tokenizedStock.trade.tradingUnavailable",
    short: "tokenizedStock.trade.tradingUnavailableShort"
  }
};
