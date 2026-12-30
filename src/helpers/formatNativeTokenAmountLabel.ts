import { formatWeiAsEther } from "@/helpers/formatWeiAsEther";
import { formatLocaleDecimalAmount } from "@/helpers/intl/formatLocaleNumber";
import { getInitialLocale } from "@/i18n/getInitialLocale";

/** Locale-safe numeric amount for balance comparisons (never parse display labels). */
export const parseNativeTokenAmountFromWei = (wei: bigint): number => {
  const amount = Number.parseFloat(formatWeiAsEther(wei));
  return Number.isFinite(amount) ? amount : 0;
};

export const formatNativeTokenAmountLabel = (wei: bigint): string => {
  const n = parseNativeTokenAmountFromWei(wei);
  if (!Number.isFinite(n)) {
    return formatWeiAsEther(wei);
  }

  return formatLocaleDecimalAmount(n, getInitialLocale());
};
