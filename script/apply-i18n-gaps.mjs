import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const overridesDir = path.join(__dirname, "../src/i18n/overrides");
const gapsDir = path.join(__dirname, "i18n-gaps");

const locales = [
  "de",
  "es",
  "fr",
  "id",
  "ja",
  "ms",
  "ru",
  "ta",
  "uk",
  "vi",
  "zh"
];

for (const locale of locales) {
  const gapPaths = [
    path.join(gapsDir, `${locale}.json`),
    path.join(gapsDir, `${locale}-round2.json`)
  ];

  let extras = {};
  for (const gapPath of gapPaths) {
    if (!fs.existsSync(gapPath)) {
      continue;
    }
    extras = { ...extras, ...JSON.parse(fs.readFileSync(gapPath, "utf8")) };
  }

  if (!Object.keys(extras).length) {
    console.warn(`skip ${locale}: no gap file`);
    continue;
  }
  const filePath = path.join(overridesDir, `${locale}.json`);
  const current = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const merged = { ...current, ...extras };
  fs.writeFileSync(filePath, `${JSON.stringify(merged, null, 2)}\n`);
  console.log(`${locale}: patched ${Object.keys(extras).length} keys`);
}
