import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { getInitialLocale } from "@/i18n/getInitialLocale";

const humanize = (n: number): string =>
  Number.isFinite(n) ? formatLocaleNumber(n, {}, getInitialLocale()) : "";

export default humanize;
