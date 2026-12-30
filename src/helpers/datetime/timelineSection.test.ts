import { describe, expect, it } from "vitest";
import {
  groupByTimeline,
  timelineSection
} from "@/helpers/datetime/timelineSection";

/** A Thursday, at noon. */
const NOW = new Date(2026, 11, 24, 12).getTime();
const at = (month: number, day: number, hour = 9, year = 2026) =>
  new Date(year, month - 1, day, hour).getTime();
const label = (moment: number, locale: "en" | "tr" = "en") =>
  timelineSection(moment, locale, NOW)?.label;

describe("timelineSection", () => {
  it("names today and yesterday by the calendar, not by hours", () => {
    expect(label(at(12, 24, 0))).toBe("Today");
    expect(label(at(12, 23, 23))).toBe("Yesterday");
    expect(label(at(12, 23, 0), "tr")).toBe("Dün");
  });

  it("goes on to this week, this month and then month by month", () => {
    expect(label(at(12, 21))).toBe("This week");
    expect(label(at(12, 20))).toBe("This month");
    expect(label(at(11, 30))).toBe("November");
    expect(label(at(11, 30), "tr")).toBe("Kasım");
    expect(label(at(11, 30, 9, 2025))).toBe("November 2025");
  });

  it("takes a clock running ahead for today", () => {
    expect(label(at(12, 25))).toBe("Today");
  });

  it("knows no section for no date", () => {
    expect(timelineSection("soon", "en", NOW)).toBeNull();
  });
});

describe("groupByTimeline", () => {
  it("cuts a list into sections and keeps its order", () => {
    const moments = [at(12, 24), at(12, 24, 1), at(12, 23), at(10, 2)];
    const groups = groupByTimeline(moments, (moment) => moment, "en", NOW);

    expect(
      groups.map(({ items, section }) => [section?.label, items.length])
    ).toEqual([
      ["Today", 2],
      ["Yesterday", 1],
      ["October", 1]
    ]);
  });

  it("leaves an undated item with the ones around it", () => {
    const groups = groupByTimeline(
      [at(12, 24), null, at(12, 24, 2)],
      (moment) => moment,
      "en",
      NOW
    );

    expect(groups).toHaveLength(1);
    expect(groups[0].items).toHaveLength(3);
  });
});
