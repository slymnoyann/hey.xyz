import {
  formatLocaleDateTime,
  formatLocaleDayKey,
  formatLocaleNotificationDayLabel
} from "@/helpers/intl/formatLocaleDateTime";
import { getInitialLocale } from "@/i18n/getInitialLocale";
import type { Locale } from "@/i18n/types";

export type DateTimeFormatKey =
  | "accountJoined"
  | "collectEnd"
  | "fullPost"
  | "postTimestampTooltip"
  | "premiumExpiry"
  | "session";

const formatLocalizedDateTime = (
  date: Date | string,
  formatKey: DateTimeFormatKey
) => formatLocaleDateTime(date, formatKey, getInitialLocale());

export const formatLocalizedUnixDateTime = (
  unixSeconds: number,
  formatKey: DateTimeFormatKey,
  locale: Locale
) => formatLocaleDateTime(new Date(unixSeconds * 1000), formatKey, locale);

export { formatLocaleDayKey, formatLocaleNotificationDayLabel };

export default formatLocalizedDateTime;
