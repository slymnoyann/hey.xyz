import en from "../src/i18n/locales/en.ts";
import locales from "../src/i18n/locales/index.ts";
import tr from "../src/i18n/locales/tr.ts";

function flatten(obj, prefix = "") {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      Object.assign(out, flatten(v, path));
    } else if (typeof v === "string") {
      out[path] = v;
    }
  }
  return out;
}

const enFlat = flatten(en);
const trFlat = flatten(tr);
const trTranslated = Object.keys(enFlat).filter((k) => trFlat[k] !== enFlat[k]);

console.log(
  "=== Keys translated in TR but still English in other locales ===\n"
);
for (const [loc, messages] of Object.entries(locales)) {
  if (loc === "tr") continue;
  const flat = flatten(messages);
  const gap = trTranslated.filter(
    (k) => flat[k] === enFlat[k] && trFlat[k] !== enFlat[k]
  );
  console.log(`${loc}: ${gap.length}`);
}

const mentionPrefix = "home.composer.mention.";
console.log("\n=== Mention keys status ===");
for (const k of Object.keys(enFlat).filter((key) =>
  key.startsWith(mentionPrefix)
)) {
  console.log(`\n${k}`);
  console.log(`  en: ${enFlat[k]}`);
  for (const [loc, messages] of Object.entries({ ...locales, en })) {
    console.log(`  ${loc}: ${flatten(messages)[k]}`);
  }
}
