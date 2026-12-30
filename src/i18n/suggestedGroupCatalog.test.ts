import { beforeAll, describe, expect, it } from "vitest";
import { SUGGESTED_GROUP_ADDRESSES } from "@/data/suggestedGroups";
import {
  loadSuggestedGroupCopy,
  resolveSuggestedGroupCopy,
  SUGGESTED_GROUP_COPY_BY_LOCALE
} from "@/i18n/suggestedGroupCatalog";
import type { Locale } from "@/i18n/types";

const locales: Locale[] = [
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

beforeAll(async () => {
  await Promise.all(locales.map(loadSuggestedGroupCopy));
});

describe("resolveSuggestedGroupCopy", () => {
  it("covers every suggested group address in every locale", () => {
    for (const address of SUGGESTED_GROUP_ADDRESSES) {
      for (const locale of locales) {
        expect(SUGGESTED_GROUP_COPY_BY_LOCALE[locale]).toBeDefined();
        const copy = resolveSuggestedGroupCopy(address, locale);
        expect(copy?.name.trim()).toBeTruthy();
        expect(copy?.description.trim()).toBeTruthy();
      }
    }
  });

  it("returns Turkish copy for Crypto", () => {
    expect(
      resolveSuggestedGroupCopy(
        "0xEC49Ec8BA687d3Bc20930466Fb0943D60F63fb4F",
        "tr"
      )
    ).toEqual(SUGGESTED_GROUP_COPY_BY_LOCALE.tr?.crypto);
  });
});
