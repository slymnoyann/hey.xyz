import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, "..");
const outputDir = join(rootDir, "public", "emojis");
const shortcodeDir = join(outputDir, "shortcodes");
const overridesDir = join(outputDir, "overrides");
const basePath = join(rootDir, "script", "data", "emoji-base.json");
const emojibaseDir = join(rootDir, "node_modules", "emojibase-data");
const cldrDir = join(
  rootDir,
  "node_modules",
  "cldr-annotations-full",
  "annotations"
);

const LOCALES = [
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

const EMOJIBASE_LOCALES = new Set([
  "de",
  "en",
  "es",
  "fr",
  "ja",
  "ms",
  "ru",
  "uk",
  "vi",
  "zh"
]);

const CLDR_LOCALES = new Set(["id", "ta", "tr"]);

const EN_CATEGORY_TO_KEY = {
  Activities: "activities",
  "Animals & Nature": "animalsNature",
  Flags: "flags",
  "Food & Drink": "foodDrink",
  Objects: "objects",
  "People & Body": "peopleBody",
  "Smileys & Emotion": "smileysEmotion",
  Symbols: "symbols",
  "Travel & Places": "travelPlaces"
};

const GROUP_TO_KEY = {
  0: "smileysEmotion",
  1: "peopleBody",
  2: "objects",
  3: "animalsNature",
  4: "foodDrink",
  5: "travelPlaces",
  6: "activities",
  7: "objects",
  8: "symbols",
  9: "flags"
};

const GROUP_TO_EN_CATEGORY = {
  0: "Smileys & Emotion",
  1: "People & Body",
  2: "Component",
  3: "Animals & Nature",
  4: "Food & Drink",
  5: "Travel & Places",
  6: "Activities",
  7: "Objects",
  8: "Symbols",
  9: "Flags"
};

const CATEGORY_TRANSLATIONS = {
  de: {
    activities: "Aktivitäten",
    animalsNature: "Tiere & Natur",
    flags: "Flaggen",
    foodDrink: "Essen & Trinken",
    objects: "Objekte",
    peopleBody: "Menschen & Körper",
    smileysEmotion: "Smileys & Emotion",
    symbols: "Symbole",
    travelPlaces: "Reisen & Orte"
  },
  en: {
    activities: "Activities",
    animalsNature: "Animals & Nature",
    flags: "Flags",
    foodDrink: "Food & Drink",
    objects: "Objects",
    peopleBody: "People & Body",
    smileysEmotion: "Smileys & Emotion",
    symbols: "Symbols",
    travelPlaces: "Travel & Places"
  },
  es: {
    activities: "Actividades",
    animalsNature: "Animales y naturaleza",
    flags: "Banderas",
    foodDrink: "Comida y bebida",
    objects: "Objetos",
    peopleBody: "Personas y cuerpo",
    smileysEmotion: "Emoticonos y emociones",
    symbols: "Símbolos",
    travelPlaces: "Viajes y lugares"
  },
  fr: {
    activities: "Activités",
    animalsNature: "Animaux et nature",
    flags: "Drapeaux",
    foodDrink: "Nourriture et boisson",
    objects: "Objets",
    peopleBody: "Personnes et corps",
    smileysEmotion: "Smileys et émotion",
    symbols: "Symboles",
    travelPlaces: "Voyages et lieux"
  },
  id: {
    activities: "Aktivitas",
    animalsNature: "Hewan & Alam",
    flags: "Bendera",
    foodDrink: "Makanan & Minuman",
    objects: "Objek",
    peopleBody: "Orang & Tubuh",
    smileysEmotion: "Emotikon & Emosi",
    symbols: "Simbol",
    travelPlaces: "Perjalanan & Tempat"
  },
  ja: {
    activities: "アクティビティ",
    animalsNature: "動物と自然",
    flags: "旗",
    foodDrink: "食べ物と飲み物",
    objects: "オブジェクト",
    peopleBody: "人と身体",
    smileysEmotion: "顔文字と感情",
    symbols: "記号",
    travelPlaces: "旅行と場所"
  },
  ms: {
    activities: "Aktiviti",
    animalsNature: "Haiwan & Alam",
    flags: "Bendera",
    foodDrink: "Makanan & Minuman",
    objects: "Objek",
    peopleBody: "Orang & Badan",
    smileysEmotion: "Smiley & Emosi",
    symbols: "Simbol",
    travelPlaces: "Perjalanan & Tempat"
  },
  ru: {
    activities: "Досуг",
    animalsNature: "Животные и природа",
    flags: "Флаги",
    foodDrink: "Еда и напитки",
    objects: "Предметы",
    peopleBody: "Люди и тело",
    smileysEmotion: "Смайлики и эмоции",
    symbols: "Символы",
    travelPlaces: "Путешествия и места"
  },
  ta: {
    activities: "செயல்பாடுகள்",
    animalsNature: "விலங்குகள் & இயற்கை",
    flags: "கொடிகள்",
    foodDrink: "உணவு & பானம்",
    objects: "பொருட்கள்",
    peopleBody: "மக்கள் & உடல்",
    smileysEmotion: "ஸ்மைலிகள் & உணர்ச்சிகள்",
    symbols: "சின்னங்கள்",
    travelPlaces: "பயணம் & இடங்கள்"
  },
  tr: {
    activities: "Aktiviteler",
    animalsNature: "Hayvanlar ve Doğa",
    flags: "Bayraklar",
    foodDrink: "Yiyecek ve İçecek",
    objects: "Nesneler",
    peopleBody: "İnsanlar ve Vücut",
    smileysEmotion: "Suratlar ve Duygular",
    symbols: "Semboller",
    travelPlaces: "Seyahat ve Yerler"
  },
  uk: {
    activities: "Дозвілля",
    animalsNature: "Тварини та природа",
    flags: "Прапори",
    foodDrink: "Їжа та напої",
    objects: "Предмети",
    peopleBody: "Люди та тіло",
    smileysEmotion: "Смайли та емоції",
    symbols: "Символи",
    travelPlaces: "Подорожі та місця"
  },
  vi: {
    activities: "Hoạt động",
    animalsNature: "Động vật và thiên nhiên",
    flags: "Cờ",
    foodDrink: "Đồ ăn và thức uống",
    objects: "Đồ vật",
    peopleBody: "Con người và cơ thể",
    smileysEmotion: "Mặt cười và cảm xúc",
    symbols: "Biểu tượng",
    travelPlaces: "Du lịch và địa điểm"
  },
  zh: {
    activities: "活动",
    animalsNature: "动物与自然",
    flags: "旗帜",
    foodDrink: "食物与饮料",
    objects: "物品",
    peopleBody: "人物与身体",
    smileysEmotion: "表情符号与情感",
    symbols: "符号",
    travelPlaces: "旅行与地点"
  }
};

const loadJson = (path) => JSON.parse(readFileSync(path, "utf8"));

const loadJsonIfExists = (path) => {
  try {
    return loadJson(path);
  } catch {
    return null;
  }
};

const loadEmojiOverrides = (locale) => {
  const merged = {};

  for (const suffix of [`${locale}.json`, `${locale}.flags.json`]) {
    const overrides = loadJsonIfExists(join(overridesDir, suffix));

    if (overrides) {
      Object.assign(merged, overrides);
    }
  }

  return merged;
};

const applyEmojiOverrides = (emojis, overrides) => {
  if (!Object.keys(overrides).length) {
    return emojis;
  }

  return emojis.map((emoji) => {
    const override = overrides[emoji.emoji];

    if (!override) {
      return emoji;
    }

    return {
      ...emoji,
      ...(override.description ? { description: override.description } : {}),
      ...(override.tags ? { tags: override.tags } : {})
    };
  });
};

const buildEmojiSearchText = (emoji) =>
  `${emoji.description} ${emoji.aliases.join(" ")} ${emoji.tags.join(" ")}`
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

const withSearchField = (emoji) => ({
  ...emoji,
  search: buildEmojiSearchText(emoji)
});

const normalizeEmojiKey = (emoji) => emoji.replace(/\uFE0F/g, "");

const getCldrEntry = (cldrMap, emoji) => {
  if (!cldrMap) {
    return null;
  }

  return cldrMap[emoji] ?? cldrMap[normalizeEmojiKey(emoji)] ?? null;
};

const getEmojibaseEntry = (map, emoji) =>
  map.get(emoji) ?? map.get(normalizeEmojiKey(emoji)) ?? null;

const buildEmojibaseMap = (locale) => {
  const data = loadJson(join(emojibaseDir, locale, "data.json"));
  const map = new Map();

  for (const entry of data) {
    if (!entry.emoji) {
      continue;
    }

    map.set(entry.emoji, entry);
    map.set(normalizeEmojiKey(entry.emoji), entry);
  }

  return map;
};

const buildCldrMap = (locale) => {
  const data = loadJson(join(cldrDir, locale, "annotations.json"));
  return data.annotations.annotations;
};

const getCategoryLabel = (locale, categoryKey) =>
  CATEGORY_TRANSLATIONS[locale][categoryKey] ??
  CATEGORY_TRANSLATIONS.en[categoryKey];

const resolveCategoryKey = (baseEntry, emojibaseEntry) => {
  if (emojibaseEntry?.group !== undefined) {
    return GROUP_TO_KEY[emojibaseEntry.group] ?? "objects";
  }

  return EN_CATEGORY_TO_KEY[baseEntry.category] ?? "objects";
};

const localizeEntry = (
  baseEntry,
  locale,
  emojibaseLocaleMap,
  emojibaseEnMap,
  cldrMap
) => {
  const emojibaseEntry =
    getEmojibaseEntry(emojibaseLocaleMap, baseEntry.emoji) ??
    getEmojibaseEntry(emojibaseEnMap, baseEntry.emoji);
  const cldrEntry = getCldrEntry(cldrMap, baseEntry.emoji);
  const categoryKey = resolveCategoryKey(baseEntry, emojibaseEntry);

  if (CLDR_LOCALES.has(locale) && cldrEntry) {
    return {
      aliases: baseEntry.aliases,
      category: getCategoryLabel(locale, categoryKey),
      categoryKey,
      description: cldrEntry.tts?.[0] ?? baseEntry.description,
      emoji: baseEntry.emoji,
      tags: cldrEntry.default ?? baseEntry.tags
    };
  }

  const localizedEmojibaseEntry = getEmojibaseEntry(
    emojibaseLocaleMap,
    baseEntry.emoji
  );

  if (localizedEmojibaseEntry) {
    return {
      aliases: baseEntry.aliases,
      category: getCategoryLabel(locale, categoryKey),
      categoryKey,
      description: localizedEmojibaseEntry.label,
      emoji: baseEntry.emoji,
      tags: localizedEmojibaseEntry.tags ?? []
    };
  }

  if (cldrEntry) {
    return {
      aliases: baseEntry.aliases,
      category: getCategoryLabel(locale, categoryKey),
      categoryKey,
      description: cldrEntry.tts?.[0] ?? baseEntry.description,
      emoji: baseEntry.emoji,
      tags: cldrEntry.default ?? baseEntry.tags
    };
  }

  return {
    aliases: baseEntry.aliases,
    category: getCategoryLabel(locale, categoryKey),
    categoryKey,
    description: baseEntry.description,
    emoji: baseEntry.emoji,
    tags: baseEntry.tags
  };
};

const toAliasList = (value) => {
  if (!value) {
    return [];
  }

  return (Array.isArray(value) ? value : [value]).filter(
    (alias) => typeof alias === "string" && alias.length > 0
  );
};

const buildBaseEmojisFromEmojibase = () => {
  const data = loadJson(join(emojibaseDir, "en", "data.json"));
  const shortcodes = loadJson(
    join(emojibaseDir, "en", "shortcodes", "emojibase.json")
  );

  return data
    .filter(
      (entry) =>
        entry?.emoji &&
        entry.type === 1 &&
        entry.group !== undefined &&
        entry.group !== 2
    )
    .map((entry) => ({
      aliases: toAliasList(shortcodes[entry.hexcode]),
      category: GROUP_TO_EN_CATEGORY[entry.group] ?? "Objects",
      description: entry.label,
      emoji: entry.emoji,
      tags: Array.isArray(entry.tags) ? entry.tags : []
    }));
};

const baseEmojis = buildBaseEmojisFromEmojibase();
writeFileSync(basePath, `${JSON.stringify(baseEmojis, null, 2)}\n`);
console.log(`Generated emoji.json (${baseEmojis.length} emojis)`);

const emojibaseEnMap = buildEmojibaseMap("en");

mkdirSync(outputDir, { recursive: true });
mkdirSync(shortcodeDir, { recursive: true });

for (const locale of LOCALES) {
  const emojibaseLocaleMap = EMOJIBASE_LOCALES.has(locale)
    ? buildEmojibaseMap(locale)
    : new Map();
  const cldrMap = CLDR_LOCALES.has(locale) ? buildCldrMap(locale) : null;
  const localized = baseEmojis.map((entry) =>
    localizeEntry(entry, locale, emojibaseLocaleMap, emojibaseEnMap, cldrMap)
  );
  const withOverrides = applyEmojiOverrides(
    localized,
    loadEmojiOverrides(locale)
  );
  const withSearch = withOverrides.map(withSearchField);

  writeFileSync(
    join(outputDir, `${locale}.json`),
    `${JSON.stringify(withSearch)}\n`
  );

  // Autocomplete only needs the shortcode, its label and its aliases. Dropping
  // category/tags/search keeps this ~4x smaller than the picker payload.
  const shortcodes = withOverrides.map(({ aliases, description, emoji }) => [
    emoji,
    description,
    aliases
  ]);

  writeFileSync(
    join(shortcodeDir, `${locale}.json`),
    `${JSON.stringify(shortcodes)}\n`
  );

  console.log(`Generated ${locale}.json (${withSearch.length} emojis)`);
}
