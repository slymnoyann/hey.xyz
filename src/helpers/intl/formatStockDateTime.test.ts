import { describe, expect, it } from "vitest";
import {
  formatStockAxisLabel,
  formatStockPointTime
} from "@/helpers/intl/formatStockDateTime";

/** Mid-day so a 30 minute gap can never cross a UTC day boundary. */
const MIDDAY = Date.parse("2026-09-25T12:00:00.000Z");
const HALF_HOUR_LATER = Date.parse("2026-09-25T12:30:00.000Z");

describe("formatStockAxisLabel", () => {
  it("renders 1D ticks as clock times", () => {
    // Locale-dependent shape: "18:15" in a 24h locale, "12:00 PM" in a 12h one.
    expect(formatStockAxisLabel(MIDDAY, "en", "1D")).toMatch(/\d{1,2}:\d{2}/);
  });

  /**
   * The regression this guards: with day/month labels, every intraday tick in a
   * single session rendered the same text, so a 1D chart looked frozen next to a
   * 1W chart and the axis carried no information.
   */
  it("separates two points half an hour apart on a 1D range", () => {
    const first = formatStockAxisLabel(MIDDAY, "en", "1D");
    const second = formatStockAxisLabel(HALF_HOUR_LATER, "en", "1D");

    expect(second).not.toBe(first);
  });

  it("buckets multi-day ranges by calendar day", () => {
    const first = formatStockAxisLabel(MIDDAY, "en", "5D");
    const second = formatStockAxisLabel(HALF_HOUR_LATER, "en", "5D");

    expect(first).toBe(second);
    expect(first).not.toMatch(/\d{2}:\d{2}/);
    expect(first).toMatch(/25/);
  });

  it("treats only 1D as intraday", () => {
    for (const range of ["5D", "1M", "6M", "YTD", "1Y"] as const) {
      expect(formatStockAxisLabel(MIDDAY, "en", range)).not.toMatch(
        /\d{1,2}:\d{2}/
      );
    }
  });

  it("includes the year on multi-year ranges", () => {
    for (const range of ["5Y", "MAX"] as const) {
      expect(formatStockAxisLabel(MIDDAY, "en", range)).toMatch(/2026/);
    }
  });

  it("returns an empty label for an unparsable timestamp", () => {
    expect(formatStockAxisLabel(Number.NaN, "en", "1D")).toBe("");
  });
});

describe("formatStockPointTime", () => {
  it("reads an intraday point by clock time", () => {
    expect(formatStockPointTime(MIDDAY, "en", "1D")).toMatch(/\d{1,2}:\d{2}/);
    expect(formatStockPointTime(MIDDAY, "en", "5D")).toMatch(/\d{1,2}:\d{2}/);
  });

  it("reads a multi-day point by date and keeps the year", () => {
    const label = formatStockPointTime(MIDDAY, "en", "1M");

    expect(label).toMatch(/2026/);
    expect(label).not.toMatch(/\d{1,2}:\d{2}/);
  });

  /** A 1M range in late December crosses into the next year, so the year is required. */
  it("distinguishes the same day in different years", () => {
    const thisYear = formatStockPointTime(
      Date.parse("2026-01-10T12:00:00.000Z"),
      "en",
      "1M"
    );
    const lastYear = formatStockPointTime(
      Date.parse("2025-12-10T12:00:00.000Z"),
      "en",
      "1M"
    );

    expect(thisYear).not.toBe(lastYear);
  });

  it("returns an empty label for an unparsable timestamp", () => {
    expect(formatStockPointTime(Number.NaN, "en", "1M")).toBe("");
  });
});
