import type { BridgeRecord } from "@/helpers/bridge/transferRecord";
import { formatLocaleDayKey } from "@/helpers/intl/formatLocaleDateTime";

export interface HistoryDay {
  /** The day in the reader's own zone, "2026-12-25". */
  key: string;
  name: "date" | "today" | "yesterday";
  records: BridgeRecord[];
}

/** The day before, whatever a change of the clocks has done to its length. */
const dayBefore = (now: Date): Date =>
  new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12);

/** Transfers under the day they were sent on, in the order they come in. */
export const historyDays = (
  records: readonly BridgeRecord[],
  now = new Date()
): HistoryDay[] => {
  const today = formatLocaleDayKey(now);
  const yesterday = formatLocaleDayKey(dayBefore(now));
  const days: HistoryDay[] = [];

  for (const record of records) {
    const key = formatLocaleDayKey(new Date(record.sentAt));
    const day = days.find((known) => known.key === key);

    if (day) {
      day.records.push(record);
    } else {
      days.push({
        key,
        name:
          key === today ? "today" : key === yesterday ? "yesterday" : "date",
        records: [record]
      });
    }
  }

  return days;
};
