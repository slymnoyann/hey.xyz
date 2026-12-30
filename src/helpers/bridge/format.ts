import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import {
  formatBalanceLabel,
  formatRawAmount,
  formatUsdLabel,
  formatUsdZero
} from "@/helpers/lifi/amount";
import type { Locale } from "@/i18n/types";

export const toUnits = (raw: bigint, decimals: number): number =>
  Number(formatRawAmount(raw, decimals));

/** Smaller than this reads better as `0,0₁₀123`. */
const DUST_UNITS = 1e-7;
const MAX_FRACTION_DIGITS = 8;

/**
 * Six figures that matter, wherever the decimal mark stands, and never fewer
 * than the cents: 77,736 · 1.554,72 · 0,0321587. Cut, not rounded: a figure
 * someone is about to receive must not say more than what comes.
 */
export const formatAssetUnits = (units: number, locale: Locale): string => {
  if (!(Number.isFinite(units) && units > 0)) {
    return "0";
  }

  const digits = Math.min(
    MAX_FRACTION_DIGITS,
    Math.max(2, 5 - Math.floor(Math.log10(units)))
  );
  const scale = 10 ** digits;
  const cut = Math.floor(units * scale + 1e-6) / scale;

  return formatLocaleNumber(cut, { maximumFractionDigits: digits }, locale);
};

export const formatAssetAmount = (
  raw: bigint,
  decimals: number,
  locale: Locale
): string => {
  const units = toUnits(raw, decimals);

  return raw > 0n && units < DUST_UNITS
    ? formatBalanceLabel(raw, decimals, locale)
    : formatAssetUnits(units, locale);
};

/** The same where many stand under each other: the cents are enough there. */
export const formatListAmount = (
  raw: bigint,
  decimals: number,
  locale: Locale
): string => {
  const units = toUnits(raw, decimals);

  return units < 1
    ? formatAssetAmount(raw, decimals, locale)
    : formatLocaleNumber(
        Math.floor(units * 100 + 1e-6) / 100,
        { maximumFractionDigits: 2 },
        locale
      );
};

/** "≈ $77,82", and under a cent just "<$0,01": that is a limit, not a guess. */
export const formatAboutUsd = (usd: number | null, locale: Locale): string => {
  const label = formatUsdLabel(usd, locale) || formatUsdZero(locale);

  return label.startsWith("<") ? label : `≈ ${label}`;
};

/** "$20", written like every other sum of dollars here. */
export const formatWholeUsd = (usd: number, locale: Locale): string =>
  `$${formatLocaleNumber(usd, { maximumFractionDigits: 0 }, locale)}`;

/** "10 sn", "2 dk": every language has these from the browser itself. */
export const formatBridgeTime = (
  seconds: number,
  locale: Locale,
  unitDisplay: "long" | "short" = "short"
): string => {
  const isMinutes = seconds >= 90;

  return formatLocaleNumber(
    Math.max(1, Math.round(isMinutes ? seconds / 60 : seconds)),
    { style: "unit", unit: isMinutes ? "minute" : "second", unitDisplay },
    locale
  );
};

/** A running count: 0:07. */
export const formatBridgeClock = (seconds: number): string => {
  const whole = Math.max(0, Math.floor(seconds));

  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};
