import { describe, expect, it } from "vitest";
import { historyDays } from "./historyDays";
import type { BridgeRecord } from "./transferRecord";

const sent = (id: string, date: Date) =>
  ({ id, sentAt: date.getTime() }) as BridgeRecord;

describe("historyDays", () => {
  it("puts transfers under the day they were sent on", () => {
    const now = new Date(2026, 11, 25, 9);
    const days = historyDays(
      [
        sent("a", new Date(2026, 11, 25, 8)),
        sent("b", new Date(2026, 11, 25, 0, 1)),
        sent("c", new Date(2026, 11, 24, 23, 59)),
        sent("d", new Date(2026, 11, 1, 12))
      ],
      now
    );

    expect(
      days.map(({ key, name, records }) => [
        key,
        name,
        records.map(({ id }) => id).join("")
      ])
    ).toEqual([
      ["2026-12-25", "today", "ab"],
      ["2026-12-24", "yesterday", "c"],
      ["2026-12-01", "date", "d"]
    ]);
  });

  it("knows the day before the first of a month", () => {
    const [day] = historyDays(
      [sent("a", new Date(2026, 11, 31, 22))],
      new Date(2027, 0, 1, 0, 30)
    );

    expect(day.name).toBe("yesterday");
  });

  it("has nothing to say about nothing", () => {
    expect(historyDays([])).toEqual([]);
  });
});
