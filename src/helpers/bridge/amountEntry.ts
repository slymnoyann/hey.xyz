import type { BridgeSide } from "@/helpers/bridge/assets";

/** What the amounts are written in: the coins themselves, or dollars. */
export type AmountUnit = "coin" | "usd";

/**
 * The one amount someone typed. The other side of the transfer follows from it.
 *
 * Dollars are only a way to write it: what moves is `coins`, counted once when
 * the figure is typed. A price that ticks a minute later must not change what
 * was agreed to, and going back and forth between the two units must not either.
 */
export interface AmountEntry {
  /** In the coin of `side`, "0.0321". Empty while there is no price for it. */
  coins: string;
  /** Which amount was typed: what is paid, or what has to arrive. */
  side: BridgeSide;
  /** As typed, in `unit`. */
  text: string;
  unit: AmountUnit;
}

export const NO_AMOUNT: AmountEntry = {
  coins: "",
  side: "from",
  text: "",
  unit: "coin"
};

/** What a side's coin is like: enough to count between it and dollars. */
export interface AmountCoin {
  decimals: number;
  priceUsd: number | null;
}

/** Six figures that matter, as the field takes them: "0.0128471". */
export const toCoinText = (units: number, maxDecimals: number): string => {
  if (!(Number.isFinite(units) && units > 0)) {
    return "";
  }

  const digits = Math.min(
    maxDecimals,
    12,
    Math.max(2, 5 - Math.floor(Math.log10(units)))
  );
  const scale = 10 ** digits;
  // Cut, not rounded: a share of a balance must not come to more than it.
  const text = (Math.floor(units * scale + 1e-9) / scale).toFixed(digits);

  return text.includes(".") ? text.replace(/\.?0+$/, "") : text;
};

/** "77.87" and "50", and more places where cents say nothing: "0.0042". */
export const toDollarText = (usd: number): string => {
  if (!(Number.isFinite(usd) && usd > 0)) {
    return "";
  }

  const digits = usd >= 0.1 ? 2 : Math.min(8, 1 - Math.floor(Math.log10(usd)));
  const text = usd.toFixed(digits);

  return text.replace(/\.?0+$/, "");
};

const cutDecimals = (text: string, decimals: number): string => {
  const [whole, fraction] = text.split(".");

  return fraction === undefined || fraction.length <= decimals
    ? text
    : decimals === 0
      ? whole
      : `${whole}.${fraction.slice(0, decimals)}`;
};

const coinsFor = (
  text: string,
  unit: AmountUnit,
  { decimals, priceUsd }: AmountCoin
): string => {
  if (unit === "coin") {
    return text;
  }

  return priceUsd ? toCoinText(Number(text) / priceUsd, decimals) : "";
};

/** What was typed into one of the two fields. */
export const enterAmount = (
  typed: Pick<AmountEntry, "side" | "text" | "unit">,
  coin: AmountCoin
): AmountEntry => ({
  ...typed,
  coins: coinsFor(typed.text, typed.unit, coin)
});

/** An amount known to the last coin, a balance or a limit, in either unit. */
export const enterCoins = (
  coins: string,
  side: BridgeSide,
  unit: AmountUnit,
  { priceUsd }: AmountCoin
): AmountEntry => {
  const dollars =
    unit === "usd" && priceUsd ? toDollarText(Number(coins) * priceUsd) : "";

  return dollars
    ? { coins, side, text: dollars, unit }
    : { coins, side, text: coins, unit: "coin" };
};

/** The same figure for another coin: fifty dollars of it, or 0.05 of it. */
export const moveAmount = (
  entry: AmountEntry,
  coin: AmountCoin
): AmountEntry => {
  const text =
    entry.unit === "coin" ? cutDecimals(entry.text, coin.decimals) : entry.text;

  return { ...entry, coins: coinsFor(text, entry.unit, coin), text };
};

/** What its field shows in the unit that is on. */
export const amountText = (
  entry: AmountEntry,
  unit: AmountUnit,
  priceUsd: number | null
): string => {
  if (entry.unit === unit || !entry.text) {
    return entry.text;
  }

  return unit === "coin"
    ? entry.coins
    : priceUsd
      ? toDollarText(Number(entry.coins) * priceUsd)
      : "";
};
