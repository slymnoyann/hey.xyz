import { describe, expect, it } from "vitest";
import formatRelativeOrAbsolute from "@/helpers/datetime/formatRelativeOrAbsolute";
import type { Locale } from "@/i18n/types";

const LOCALES: Locale[] = [
  "de",
  "en",
  "es",
  "fr",
  "id",
  "ja",
  "ms",
  "ru",
  "ta",
  "tr",
  "uk",
  "vi",
  "zh"
];

const NOW = Date.parse("2026-09-08T14:00:00.000Z");
const AGO_WORDS =
  /ago|önce|hace|il y a|vor\s|назад|тому|trước|前|முன்|yang lalu|yang lepas|fa\b/i;

const hoursAgo = (hours: number): Date =>
  new Date(NOW - hours * 60 * 60 * 1000);
const minutesAgo = (minutes: number): Date =>
  new Date(NOW - minutes * 60 * 1000);

describe("formatRelativeOrAbsolute", () => {
  it("uses short hour units without ago-words in every locale", () => {
    for (const locale of LOCALES) {
      const label = formatRelativeOrAbsolute(hoursAgo(19), locale, NOW);
      expect(label, locale).toMatch(/\d/);
      expect(label, locale).not.toMatch(AGO_WORDS);
    }

    expect(formatRelativeOrAbsolute(hoursAgo(19), "tr", NOW)).toBe("19 sa.");
    expect(formatRelativeOrAbsolute(hoursAgo(24), "tr", NOW)).toBe("24 sa.");
  });

  it("uses short minute units without ago-words", () => {
    expect(formatRelativeOrAbsolute(minutesAgo(5), "tr", NOW)).toBe("5 dk.");
    expect(formatRelativeOrAbsolute(minutesAgo(5), "en", NOW)).not.toMatch(
      AGO_WORDS
    );
  });

  it("switches to a short date after 24 hours in every locale", () => {
    const posted = new Date("2026-09-07T12:00:00.000Z");

    for (const locale of LOCALES) {
      const label = formatRelativeOrAbsolute(posted, locale, NOW);
      expect(label, locale).not.toMatch(AGO_WORDS);
      expect(label, locale).not.toMatch(/sa\.|hr\b|Std\.|час|小时|giờ/i);
    }

    expect(formatRelativeOrAbsolute(posted, "tr", NOW)).toBe("7 Eyl");
    expect(formatRelativeOrAbsolute(posted, "en", NOW)).toBe("Sep 7");
  });

  it("includes the year when the post is from a previous year", () => {
    const posted = new Date("2025-09-07T12:00:00.000Z");
    expect(formatRelativeOrAbsolute(posted, "tr", NOW)).toBe("7 Eyl 2025");
    expect(formatRelativeOrAbsolute(posted, "en", NOW)).toBe("Sep 7, 2025");
  });
});
