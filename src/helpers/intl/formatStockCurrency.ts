import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import type { Locale } from "@/i18n/types";

/**
 * USD amounts on tokenized stock surfaces. Shared so the stock card and the
 * wallet's balance rows cannot drift into two different money formats.
 */
export const formatStockCurrency = (
  value: number,
  locale: Locale,
  options: Intl.NumberFormatOptions = {}
): string =>
  formatLocaleNumber(
    value,
    { currency: "USD", style: "currency", ...options },
    locale
  );

/**
 * The dollars one share costs, for the receipt and the post it shares.
 *
 * Not `formatStockCurrency`'s two decimals, for two reasons. A share price is a
 * derived number — the legs it is divided out of rarely land on a round figure,
 * so unrounded it prints the float's dust as `$2,631.579`. And a cheap share is
 * a real possibility: two decimals would round the whole price down to `$0.00`,
 * which is worse than a longer number.
 *
 * `narrowSymbol` keeps the dollar sign narrow, so every locale reads `$` rather
 * than the `US$` / `$US` / `USD` that full currency disambiguation picks.
 */
export const formatStockUnitPrice = (value: number, locale: Locale): string =>
  formatLocaleNumber(
    value >= 0.01 ? Math.round(value * 100) / 100 : value,
    {
      currency: "USD",
      currencyDisplay: "narrowSymbol",
      maximumFractionDigits: 6,
      minimumFractionDigits: 2,
      style: "currency"
    },
    locale
  );

/**
 * Turkish compact units are single letters ("B" for bin, "Mn", "Mr"), and "B"
 * reads as billion to most people, so a $472 thousand pool looked like $472
 * billion. They are spelled out instead; other locales keep their short units.
 */
const SPELLED_COMPACT_UNITS: Partial<Record<Locale, Record<string, string>>> = {
  tr: { B: "bin", Mn: "milyon", Mr: "milyar", Tn: "trilyon" }
};

/** A large dollar amount in compact form whose unit cannot be misread. */
export const formatStockCompactUsd = (
  value: number,
  locale: Locale
): string => {
  const formatted = formatStockCurrency(value, locale, {
    maximumFractionDigits: 1,
    notation: "compact"
  });
  const units = SPELLED_COMPACT_UNITS[locale];

  if (!units) {
    return formatted;
  }

  return formatted.replace(
    /(\d)\s(B|Mn|Mr|Tn)(?=\s|$)/u,
    (_match, digit: string, unit: string) => `${digit} ${units[unit] ?? unit}`
  );
};
