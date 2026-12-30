import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import en from "@/i18n/locales/en";
import {
  getEnglishOverrideSource,
  hashOverrideSource,
  type OverrideSourceHashes
} from "@/i18n/overrideProvenance";
import deOverrides from "@/i18n/overrides/de.json";
import esOverrides from "@/i18n/overrides/es.json";
import frOverrides from "@/i18n/overrides/fr.json";
import idOverrides from "@/i18n/overrides/id.json";
import jaOverrides from "@/i18n/overrides/ja.json";
import msOverrides from "@/i18n/overrides/ms.json";
import ruOverrides from "@/i18n/overrides/ru.json";
import sourceHashes from "@/i18n/overrides/sourceHashes.json";
import taOverrides from "@/i18n/overrides/ta.json";
import ukOverrides from "@/i18n/overrides/uk.json";
import viOverrides from "@/i18n/overrides/vi.json";
import zhOverrides from "@/i18n/overrides/zh.json";
import type { Locale } from "@/i18n/types";

const OVERRIDES: Partial<Record<Locale, Record<string, unknown>>> = {
  de: deOverrides,
  es: esOverrides,
  fr: frOverrides,
  id: idOverrides,
  ja: jaOverrides,
  ms: msOverrides,
  ru: ruOverrides,
  ta: taOverrides,
  uk: ukOverrides,
  vi: viOverrides,
  zh: zhOverrides
};

const SHOULD_UPDATE_HASHES = process.env.UPDATE_I18N_HASHES === "1";

const ENGLISH = en as unknown as Record<string, unknown>;

const flattenOverrides = (
  source: Record<string, unknown>,
  prefix = ""
): Array<[string, string]> => {
  const leaves: Array<[string, string]> = [];

  for (const [key, value] of Object.entries(source)) {
    const path = prefix ? `${prefix}.${key}` : key;

    if (typeof value === "string") {
      leaves.push([path, value]);
      continue;
    }

    if (value && typeof value === "object" && !Array.isArray(value)) {
      leaves.push(...flattenOverrides(value as Record<string, unknown>, path));
    }
  }

  return leaves;
};

const FLAT_OVERRIDES: Array<{ locale: Locale; key: string; value: string }> =
  Object.entries(OVERRIDES).flatMap(([locale, overrides]) =>
    flattenOverrides(overrides ?? {}).map(([key, value]) => ({
      key,
      locale: locale as Locale,
      value
    }))
  );

describe("translation override provenance", () => {
  it("only overrides keys that still exist in the English source", () => {
    const orphans = FLAT_OVERRIDES.filter(
      ({ key }) => getEnglishOverrideSource(ENGLISH, key) === null
    ).map(({ locale, key }) => `${locale}:${key}`);

    expect(orphans).toEqual([]);
  });

  it("flags overrides whose English source changed after translation", () => {
    const stale: string[] = [];
    const nextHashes: OverrideSourceHashes = {};

    for (const entry of FLAT_OVERRIDES) {
      const source = getEnglishOverrideSource(ENGLISH, entry.key);

      if (source === null) {
        continue;
      }

      const hash = hashOverrideSource(source);
      const localeHashes = (nextHashes[entry.locale] ??= {});
      localeHashes[entry.key] = hash;

      const recorded = (sourceHashes as OverrideSourceHashes)[entry.locale];

      if (recorded?.[entry.key] !== hash) {
        stale.push(`${entry.locale}:${entry.key}`);
      }
    }

    if (SHOULD_UPDATE_HASHES) {
      const sortedHashes = Object.fromEntries(
        Object.entries(nextHashes)
          .sort(([first], [second]) => first.localeCompare(second))
          .map(([locale, entries]) => [
            locale,
            Object.fromEntries(
              Object.entries(entries).sort(([first], [second]) =>
                first.localeCompare(second)
              )
            )
          ])
      );

      writeFileSync(
        "src/i18n/overrides/sourceHashes.json",
        `${JSON.stringify(sortedHashes, null, 2)}\n`
      );
      return;
    }

    expect(
      stale,
      "Re-read these overrides against the current English source, then run `UPDATE_I18N_HASHES=1 pnpm test src/i18n/overrideProvenance.test.ts`."
    ).toEqual([]);
  });
});
