import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { getInitialLocale } from "@/i18n/getInitialLocale";

export const formatCompactNumber = (value: number): string =>
  formatLocaleNumber(value, { maximumFractionDigits: 6 }, getInitialLocale());

export const formatBalanceNumber = (value: number): string =>
  formatLocaleNumber(value, { maximumFractionDigits: 4 }, getInitialLocale());
