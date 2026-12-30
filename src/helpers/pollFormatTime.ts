import { resolveLocaleTag } from "@/helpers/intl/localeTag";
import type { Locale } from "@/i18n/types";

export const formatPollRelativeTime = (
  endTimestampSeconds: number,
  locale: Locale
): string => {
  const diffSec = endTimestampSeconds - Math.floor(Date.now() / 1000);
  const formatter = new Intl.RelativeTimeFormat(resolveLocaleTag(locale), {
    numeric: "always",
    style: "narrow"
  });
  const absolute = Math.abs(diffSec);

  if (absolute < 60) {
    return formatter.format(diffSec, "second");
  }

  if (absolute < 3600) {
    return formatter.format(Math.round(diffSec / 60), "minute");
  }

  if (absolute < 86400) {
    return formatter.format(Math.round(diffSec / 3600), "hour");
  }

  return formatter.format(Math.round(diffSec / 86400), "day");
};
