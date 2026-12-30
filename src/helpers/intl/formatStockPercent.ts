import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import type { Locale } from "@/i18n/types";

/**
 * A percentage the way the reader's language writes one: "0.72%", "%0,72",
 * "0,72 %". `percent` is the figure itself, 0.72 for 0.72%. Every stock surface
 * prints through here; half of them used to put the sign behind the number in
 * every language, so "%25" and "+0,72%" stood on one screen.
 */
export const formatStockPercent = (
  percent: number,
  locale: Locale,
  {
    digits = 2,
    isSigned = false,
    minDigits = digits
  }: { digits?: number; isSigned?: boolean; minDigits?: number } = {}
): string =>
  formatLocaleNumber(
    percent / 100,
    {
      maximumFractionDigits: digits,
      minimumFractionDigits: minDigits,
      signDisplay: isSigned ? "exceptZero" : "auto",
      style: "percent"
    },
    locale
    // A real minus: the hyphen most locales print sits lower and shorter than
    // the plus, and the amounts beside it already use this one.
  ).replace("-", "\u2212");
