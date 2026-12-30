import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localesDir = path.join(__dirname, "../src/i18n/locales");

const { default: en } = await import("../src/i18n/locales/en.ts");

const locales = [
  "de",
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

const deepFillMissing = (target, source) => {
  for (const [key, value] of Object.entries(source)) {
    if (!(key in target)) {
      target[key] = structuredClone(value);
      continue;
    }

    if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      target[key] &&
      typeof target[key] === "object" &&
      !Array.isArray(target[key])
    ) {
      deepFillMissing(target[key], value);
    }
  }
};

const serializeValue = (value, indentLevel) => {
  const indent = "  ".repeat(indentLevel);

  if (typeof value === "string") {
    if (value.includes("\n")) {
      return `\n${indent}  \`${value.replace(/`/g, "\\`")}\``;
    }

    return JSON.stringify(value);
  }

  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return "null";
  }

  const entries = Object.entries(value);
  const lines = entries.map(([key, nestedValue]) => {
    const serialized = serializeValue(nestedValue, indentLevel + 1);

    if (typeof nestedValue === "string" && nestedValue.includes("\n")) {
      return `${indent}  ${key}:${serialized}`;
    }

    return `${indent}  ${key}: ${serialized}`;
  });

  return `{\n${lines.join(",\n")}\n${indent}}`;
};

for (const locale of locales) {
  const module = await import(`../src/i18n/locales/${locale}.ts`);
  const messages = structuredClone(module.default);
  deepFillMissing(messages, en);

  const body = serializeValue(messages, 1);
  const contents = `import type en from "./en";

const ${locale}: typeof en = ${body};

export default ${locale};
`;

  fs.writeFileSync(path.join(localesDir, `${locale}.ts`), contents);
  console.log(`synced ${locale}.ts`);
}
