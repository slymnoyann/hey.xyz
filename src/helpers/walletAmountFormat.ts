import { formatLocaleDecimalAmount } from "@/helpers/intl/formatLocaleNumber";
import { formatRawAmount } from "@/helpers/lifi/amount";
import { getInitialLocale } from "@/i18n/getInitialLocale";
import type { Locale } from "@/i18n/types";

/**
 * Lens `BigDecimal` balances are whole tokens ("219.865"), not wei.
 * An integer longer than the token decimals is the smallest unit and is scaled.
 * A shorter integer stays whole, so 219865 GHO cannot collapse into 219.91.
 */
export const parseLensTokenAmount = (
  value: string | number,
  decimals = 18
): number => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  const raw = value.trim();
  if (!raw) {
    return 0;
  }

  const negative = raw.startsWith("-");
  const unsigned = negative ? raw.slice(1) : raw;
  const isDecimal = unsigned.includes(".") || /[eE]/.test(unsigned);

  if (!isDecimal && decimals > 0 && unsigned.length > decimals) {
    try {
      const scaled = Number(formatRawAmount(BigInt(raw), decimals));
      return Number.isFinite(scaled) ? scaled : 0;
    } catch {
      return 0;
    }
  }

  const amount = Number(raw);
  return Number.isFinite(amount) ? amount : 0;
};

/** GHO amounts follow the active UI locale and the same 4-decimal cap as profile. */
export const formatWalletAmount = (
  value: string | number,
  locale: Locale = getInitialLocale()
): string => {
  const n = typeof value === "number" ? value : parseLensTokenAmount(value);
  if (!Number.isFinite(n)) {
    return String(value);
  }

  return formatLocaleDecimalAmount(n, locale);
};
