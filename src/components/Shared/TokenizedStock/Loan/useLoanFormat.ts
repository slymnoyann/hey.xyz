import { useMemo } from "react";
import type { QUICK_AMOUNT_PERCENTS } from "@/components/Shared/MoneySheet/AmountParts";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { useLocale } from "@/hooks/useLocale";

/** Figures as the loan sheet prints them. */
const useLoanFormat = () => {
  const { locale } = useLocale();

  return useMemo(
    () => ({
      /** Shares and USDC: up to four decimals for shares, two for dollars. */
      amount: (value: number, digits = 2) =>
        formatLocaleNumber(value, { maximumFractionDigits: digits }, locale),
      /** Rounded down: what a limit prints must be allowed when typed back. */
      limit: (value: number) =>
        formatLocaleNumber(
          Math.floor(value * 10_000) / 10_000,
          { maximumFractionDigits: 4 },
          locale
        ),
      /** Aave's yearly rates arrive as 3.79. */
      rate: (percent: number) =>
        formatLocaleNumber(
          percent / 100,
          { maximumFractionDigits: 1, style: "percent" },
          locale
        ),
      share: (percent: (typeof QUICK_AMOUNT_PERCENTS)[number]) =>
        formatLocaleNumber(percent / 100, { style: "percent" }, locale)
    }),
    [locale]
  );
};

export default useLoanFormat;
