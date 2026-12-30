import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { floorCents } from "@/helpers/stockLoan/loanMath";
import type { Locale } from "@/i18n/types";

/** From here on cents only make a limit harder to read. */
const WHOLE_DOLLARS_FROM = 10;

/**
 * The most USDC somebody can get, "749" or "0.74". Rounded down either way: a
 * limit that prints more than it allows is refused when typed back.
 */
export const formatLoanLimit = (usd: number, locale: Locale): string => {
  const isWhole = usd >= WHOLE_DOLLARS_FROM;
  const digits = isWhole ? 0 : 2;

  return formatLocaleNumber(
    isWhole ? Math.floor(usd) : floorCents(usd),
    { maximumFractionDigits: digits, minimumFractionDigits: digits },
    locale
  );
};
