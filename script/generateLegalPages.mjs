import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const locales = [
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
const pages = ["terms", "privacy", "guidelines", "copyright"];

const contentOf = (module) => {
  const value = Object.values(module).find(
    (entry) =>
      entry &&
      typeof entry === "object" &&
      !Array.isArray(entry) &&
      typeof entry.title === "string" &&
      entry.sections &&
      typeof entry.sections === "object"
  );

  if (!value) {
    throw new Error("legal page module has no content export");
  }

  return value;
};

const catalog = {};

for (const page of pages) {
  catalog[page] = {};

  for (const locale of locales) {
    const file = join(root, "src/i18n/locales/pages", page, `${locale}.ts`);
    const module = await import(pathToFileURL(file).href);
    catalog[page][locale] = contentOf(module);
  }
}

writeFileSync(
  join(root, "public/og/legal-pages.json"),
  JSON.stringify(catalog)
);
console.log("legal pages json written");
