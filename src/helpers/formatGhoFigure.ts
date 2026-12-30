import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import type { Locale } from "@/i18n/types";

const DECIMALS = 18;
const WHOLE = 10n ** BigInt(DECIMALS);
/** Social payments are a few cents, so below one the cents alone say little. */
const SMALL_DIGITS = 4;

/**
 * An amount of GHO as a figure to read: to the cent, and below one to a hundredth
 * of one. Cut, never rounded up, so it does not promise more than there is.
 */
export const formatGhoFigure = (wei: bigint, locale: Locale): string => {
  if (wei <= 0n) {
    return formatLocaleNumber(0, {}, locale);
  }

  const digits = wei >= WHOLE ? 2 : SMALL_DIGITS;
  const units = wei / 10n ** BigInt(DECIMALS - digits);
  const smallest = 1 / 10 ** SMALL_DIGITS;

  if (units === 0n) {
    return `<${formatLocaleNumber(smallest, { maximumFractionDigits: SMALL_DIGITS }, locale)}`;
  }

  return formatLocaleNumber(
    Number(units) / 10 ** digits,
    { maximumFractionDigits: digits, minimumFractionDigits: 2 },
    locale
  );
};
