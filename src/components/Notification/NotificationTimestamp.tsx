import { memo, useMemo } from "react";
import { formatClockTime } from "@/helpers/datetime/formatClockTime";
import { timelineSection } from "@/helpers/datetime/timelineSection";
import { resolveLocaleTag } from "@/helpers/intl/localeTag";
import { useLocale } from "@/hooks/useLocale";
import useRelativeTimeLabel from "@/hooks/useRelativeTimeLabel";

/** Ends the sentence it belongs to, and never breaks in two. */
const NotificationTimestamp = ({ timestamp }: { timestamp: string }) => {
  const { locale } = useLocale();
  const label = useRelativeTimeLabel(timestamp, locale);
  const exact = useMemo(
    () =>
      new Intl.DateTimeFormat(resolveLocaleTag(locale), {
        dateStyle: "medium",
        timeStyle: "short"
      }).format(new Date(timestamp)),
    [locale, timestamp]
  );
  // Under "Yesterday" the hour says more than the date.
  const isYesterday = timelineSection(timestamp, locale)?.key === "yesterday";

  return (
    <time
      className="whitespace-nowrap text-text-tertiary tabular-nums"
      dateTime={timestamp}
      title={exact}
    >
      {` · ${isYesterday ? formatClockTime(timestamp, locale) : label}`}
    </time>
  );
};

export default memo(NotificationTimestamp);
