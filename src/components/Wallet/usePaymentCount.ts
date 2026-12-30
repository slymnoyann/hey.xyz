import { useCallback } from "react";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

/** "1 payment", "95 payments", in the reader's language and digits. */
export const usePaymentCount = (): ((count: number) => string) => {
  const { locale, t } = useLocale();

  return useCallback(
    (count: number) =>
      formatTranslation(
        t(count === 1 ? "wallet.paymentCountOne" : "wallet.paymentCount"),
        { count: formatLocaleNumber(count, {}, locale) }
      ),
    [locale, t]
  );
};
