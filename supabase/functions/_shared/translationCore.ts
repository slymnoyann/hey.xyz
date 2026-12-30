import { isTraditionalChinese, toSimplifiedChinese } from "./chineseScript.ts";
import {
  detectConfidentSourceLocale,
  hasTranslatableText,
  looksLikeTargetLocale
} from "./translationGate.ts";
import {
  collectGlossary,
  type GlossaryEntry,
  MAX_GLOSSARY_ENTRIES
} from "./translationGlossary.ts";
import {
  detectTranslationRegister,
  type TranslationRegister
} from "./translationRegister.ts";
import { collectSourceTypos, type SourceTypoHint } from "./translationTypos.ts";
import { findSegmentViolations } from "./translationValidation.ts";

export {
  LEGACY_TRANSLATION_CACHE_VERSIONS,
  TRANSLATION_PIPELINE_VERSION,
  withLegacyTranslationCacheVersion
} from "./translationConstants.ts";

/**
 * Source languages are not limited to the 13 UI locales: a Korean or Portuguese
 * post must still be labelled. The only requirement is that the code is a real
 * BCP-47 tag, because it is rendered through `Intl.DisplayNames` and stored in
 * `post_translations.source_locale`.
 */
const BCP47_LOCALE_REGEX = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/;

export const normalizeSourceLocale = (value: unknown): string | null => {
  if (typeof value !== "string") {
    return null;
  }

  const code = value.trim().replace(/_/g, "-").toLowerCase();

  if (!code || !BCP47_LOCALE_REGEX.test(code)) {
    return null;
  }

  return code;
};

const sanitizeUnpairedSurrogates = (value: string): string => {
  if (!value) {
    return value;
  }

  const repaired = value.replace(
    /\\u([dD][89ABab][0-9a-fA-F]{2})\\u([dD][C-Fc-f][0-9a-fA-F]{2})/g,
    (_match, highHex: string, lowHex: string) => {
      const high = Number.parseInt(highHex, 16);
      const low = Number.parseInt(lowHex, 16);

      if (!Number.isFinite(high) || !Number.isFinite(low)) {
        return "";
      }

      try {
        return String.fromCodePoint(
          0x10000 + ((high - 0xd800) << 10) + (low - 0xdc00)
        );
      } catch {
        return "";
      }
    }
  );

  return repaired
    .replace(/\\u[dD][89A-Fa-f][0-9a-fA-F]{2}/g, "")
    .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (match) =>
      match.length === 2 ? match : ""
    )
    .replace(/\uFFFD\\?|\\\uFFFD/g, "")
    .replace(/\\ufe0[ef]|\\u200d/gi, "")
    .replace(/\\u(?![0-9a-fA-F]{4})/g, "")
    .replace(/\\[\uFE0E\uFE0F]/g, "")
    .replace(/[\uFE0E\uFE0F]+(?=\*{1,2}|#)/g, "")
    .replace(/\\(?=\*{2})/g, "")
    .replace(/\*{2}[\s\\\uFFFD]*\*{2}/g, "")
    .replace(/([.!?…,;:])([#$][A-Za-z])/g, "$1 $2");
};

interface StructureSegment {
  type: "separator" | "text";
  value: string;
}

interface MarkdownBlock {
  type: "code" | "text";
  value: string;
}

interface ProtectedMatch {
  end: number;
  start: number;
  type:
    | "amount"
    | "brand"
    | "customEmoji"
    | "emoji"
    | "gmCommand"
    | "greeting"
    | "hashtag"
    | "inlineCode"
    | "mention"
    | "url";
  value: string;
}

interface PlaceholderState {
  placeholders: Map<string, string>;
  text: string;
}

interface TranslatablePiece {
  kind: "translatable";
  placeholders: Map<string, string>;
  translatableIndex: number;
}

interface PassthroughPiece {
  kind: "code" | "separator";
  value: string;
}

type ContentPiece = PassthroughPiece | TranslatablePiece;

const isTranslatablePiece = (piece: ContentPiece): piece is TranslatablePiece =>
  piece.kind === "translatable";

export interface TranslationResponse {
  segments: string[];
  sourceLocale: string | null;
  /**
   * One entry per job when the request carried `jobSegmentCounts`. A packed
   * call translates several posts in one provider round trip, so the source
   * language has to travel per job — a single value labelled a Russian post as
   * Chinese whenever a Japanese post shared the pack.
   */
  sourceLocales?: string[];
}

export interface StructuredTranslationResult {
  /** True when at least one segment had to fall back to its source text. */
  degraded: boolean;
  /** Language of the source, or null when the provider did not name one. */
  sourceLocale: string | null;
  translatedContent: string;
}

export interface TranslationUsageLog {
  cacheHitTokens?: number;
  cacheMissTokens?: number;
  completionTokens?: number;
  /**
   * First 12 characters of each post's content hash (comma-joined for a
   * packed call), so the logs show how often one post is paid for.
   */
  contentHash?: string;
  durationMs: number;
  inputChars: number;
  model: string;
  reasoningTokens?: number;
  segmentCount: number;
  stage: "primary" | "repair" | "split";
  targetLocale: string;
}

const FENCED_CODE_REGEX = /```[\s\S]*?```/g;

/**
 * Product names that must survive translation.
 *
 * Only multi-word names and unambiguous product tokens are listed. A bare "Hey"
 * is a greeting as often as it is the app name, so it stays translatable:
 * protecting it turned "Hey User Rewards" into "Merhaba Kullanıcı Ödülleri" and
 * would also have frozen "Hey everyone".
 */
const BRAND_TERMS = [
  "Hey User Rewards",
  "Hey Social Payment",
  "Hey Premium",
  "Hey Points",
  "Hey Wallet",
  "Hey on Lens",
  "Lens Protocol",
  "OnchainGM",
  "Base Mainnet",
  "Base Chain",
  "GHO",
  "USDC",
  "USDT",
  "WETH",
  "DEGEN",
  "Lens"
];

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const BRAND_REGEX = new RegExp(
  `\\b(?:${BRAND_TERMS.map(escapeRegExp).join("|")})\\b`,
  "g"
);

/**
 * Money and points keep their source formatting: "$266.30" rendered as
 * "$266,30" next to an untouched "0.03 GHO" reads as two different currencies
 * in the same feed. A grouped or decimal number without a currency is protected
 * for the same reason — "44,444 holders" written as "44.444" is a different
 * number in half the languages that read the feed — and protecting it is the
 * only policy that cannot be argued with. Plain integers ("2026", "10") stay
 * free so a date can still take the target language's own ending.
 *
 * The match must cover the whole number. `\b` used to close the pattern, and
 * because a digit and a letter are both word characters there is no boundary
 * between them — so "$6.3B" backtracked to a match of "$6." and sent the model a
 * segment reading `⟦N0⟧3B`: the amount arrived split in half, the magnitude
 * ("B") and the second amount ("$3B") travelled as free text, and the model
 * answered by copying the whole headline. The magnitude suffix is part of the
 * number, and a letter may never follow it.
 */
const AMOUNT_NUMBER = String.raw`\d[\d.,]*`;
/** "6.3B", "3M", "1.2bn" — a magnitude glued to the digits. */
const AMOUNT_MAGNITUDE = "[KkMmBbTt](?:n)?";

const AMOUNT_REGEX = new RegExp(
  [
    String.raw`(?<![\p{L}\p{N}])(?:`,
    // "$6.3B", "€ 1,200"
    String.raw`[$€£₺]\s?${AMOUNT_NUMBER}(?:${AMOUNT_MAGNITUDE})?`,
    // "44,444", "1.100,50"
    String.raw`|\d{1,3}(?:[.,]\d{3})+(?:[.,]\d+)?(?:${AMOUNT_MAGNITUDE})?`,
    // "0.03 GHO" — the ticker belongs to the amount
    String.raw`|${AMOUNT_NUMBER}\s?(?:GHO|USDC|USDT|WETH|ETH|HP)`,
    // "6.3", "6.3B"
    String.raw`|\d+[.,]\d+(?:${AMOUNT_MAGNITUDE})?`,
    String.raw`)(?![\p{L}\p{N}])`
  ].join(""),
  "gu"
);

const BARE_DOMAIN_TLDS = new Set([
  "ac",
  "ae",
  "ag",
  "agency",
  "ai",
  "app",
  "ar",
  "art",
  "at",
  "au",
  "bank",
  "be",
  "bio",
  "biz",
  "blog",
  "blue",
  "bot",
  "box",
  "br",
  "build",
  "ca",
  "capital",
  "cash",
  "cc",
  "center",
  "ch",
  "chain",
  "chat",
  "cl",
  "cloud",
  "club",
  "cn",
  "co",
  "codes",
  "com",
  "crypto",
  "cx",
  "cz",
  "dao",
  "day",
  "de",
  "design",
  "dev",
  "digital",
  "dk",
  "earth",
  "edu",
  "email",
  "es",
  "eth",
  "eu",
  "exchange",
  "fi",
  "finance",
  "fm",
  "fr",
  "fun",
  "fund",
  "fyi",
  "game",
  "games",
  "gg",
  "gl",
  "global",
  "gov",
  "gr",
  "group",
  "guide",
  "hk",
  "hu",
  "id",
  "ie",
  "il",
  "im",
  "in",
  "info",
  "ink",
  "int",
  "io",
  "is",
  "it",
  "jp",
  "kr",
  "la",
  "life",
  "link",
  "live",
  "lol",
  "ly",
  "market",
  "me",
  "media",
  "meme",
  "mil",
  "money",
  "ms",
  "music",
  "mx",
  "my",
  "net",
  "network",
  "new",
  "news",
  "nft",
  "nl",
  "no",
  "now",
  "nz",
  "one",
  "online",
  "org",
  "page",
  "pay",
  "ph",
  "photo",
  "photos",
  "pl",
  "plus",
  "press",
  "pro",
  "pt",
  "pub",
  "red",
  "report",
  "review",
  "ro",
  "ru",
  "run",
  "sa",
  "se",
  "sg",
  "sh",
  "shop",
  "site",
  "so",
  "social",
  "sol",
  "space",
  "st",
  "store",
  "stream",
  "studio",
  "team",
  "tech",
  "th",
  "tk",
  "to",
  "today",
  "tools",
  "top",
  "tr",
  "trade",
  "tv",
  "tw",
  "ua",
  "uk",
  "us",
  "vc",
  "ventures",
  "video",
  "vip",
  "vn",
  "watch",
  "web",
  "wiki",
  "win",
  "work",
  "world",
  "ws",
  "wtf",
  "xyz",
  "za",
  "zone"
]);

/**
 * TLDs accepted on a purely-numeric single-label bare host without a path
 * (`163.com`, `360.cn`). Short ccTLDs that are also common words (`3.be`,
 * `4.do`, `6.in`, `9.me`, `10.to`) are excluded so glued numbered list items
 * never freeze as URLs.
 */
const NUMERIC_HOST_TLDS = new Set([
  "app",
  "cn",
  "com",
  "dev",
  "eth",
  "gg",
  "io",
  "net",
  "org",
  "xyz"
]);

const LEGACY_BARE_DOMAIN_REGEX =
  /\b(?!https?:\/\/)(?:[\w-]+\.)+[a-z]{2,}(?:\/[^\s<>"')\]]*)?/gi;

/**
 * Distinguishes real bare domains (`youtu.be/abc`, `hey.xyz`, `163.com`,
 * `HEY.XYZ`) from glued numbered list items (`3.Transfer`, `10.You`, `4.do`),
 * glued sentences (`end.Next`), and abbreviations (`Mr.Smith`).
 */
export const isLikelyBareDomain = (candidate: string): boolean => {
  const slashIndex = candidate.indexOf("/");
  const host = slashIndex === -1 ? candidate : candidate.slice(0, slashIndex);
  const hasPath = slashIndex !== -1;

  if (host.includes("_")) {
    return false;
  }

  const labels = host.split(".");

  if (labels.length < 2) {
    return false;
  }

  const tld = labels[labels.length - 1];
  const isLowerTld = /^[a-z]{2,}$/.test(tld);
  const isUpperTld = /^[A-Z]{2,}$/.test(tld);

  // Title-Case words (`3.Transfer`, `end.Next`, `Mr.Smith`) are never TLDs.
  // An all-caps TLD (`HEY.XYZ`) is accepted only when the host itself is caps.
  if (!isLowerTld) {
    if (!isUpperTld || host !== host.toUpperCase()) {
      return false;
    }
  }

  const tldLower = tld.toLowerCase();

  if (!BARE_DOMAIN_TLDS.has(tldLower)) {
    return false;
  }

  if (labels.length === 2 && /^\d+$/.test(labels[0]) && !hasPath) {
    return NUMERIC_HOST_TLDS.has(tldLower);
  }

  return true;
};

/**
 * True when the source contains a token that pre-v17 bare-domain protection
 * froze as `⟦U0⟧` even though it is ordinary prose (`3.Transfer`, `4.Use`,
 * `end.Next`, `Mr.Smith`). Used by `isStaleTranslationRow` to re-translate only
 * the affected pre-v17 cached rows without invalidating the rest of the corpus.
 */
export const hasLegacyFalseBareDomain = (content: string): boolean => {
  const stripped = content
    .replace(FENCED_CODE_REGEX, " ")
    .replace(/`[^`\n]+`/g, " ")
    .replace(/https?:\/\/\S+/gi, " ");

  LEGACY_BARE_DOMAIN_REGEX.lastIndex = 0;

  for (const match of stripped.matchAll(LEGACY_BARE_DOMAIN_REGEX)) {
    if (!isLikelyBareDomain(match[0])) {
      return true;
    }
  }

  return false;
};

// HTML entities are decoded before a plan is built (see decodeHtmlEntityText),
// so no entity reaches these patterns and none needs a placeholder token.
const PROTECTION_PATTERNS: Array<{
  regex: RegExp;
  type: ProtectedMatch["type"];
  validate?: (match: string) => boolean;
}> = [
  {
    regex:
      /\bhttps?:\/\/([\p{L}\p{N}_-]+(?:(?:\.[\p{L}\p{N}_-]+)+))([\p{L}\p{N}_.,@?^=%&:/~+#-]*[\p{L}\p{N}_@?^=%&/~+#-])/giu,
    type: "url"
  },
  {
    // Bare domains such as `youtu.be/abc` — unprotected these get wrapped in
    // `<>` and spaced by the model (`<youtu.be/a bc>`). Validated so glued
    // numbered items (`3.Transfer`, `10.You`) and glued sentences (`end.Next`)
    // stay translatable prose.
    regex: /\b(?!https?:\/\/)(?:[\w-]+\.)+[a-z]{2,}(?:\/[^\s<>"')\]]*)?/gi,
    type: "url",
    validate: isLikelyBareDomain
  },
  {
    // OnchainGM commands (`gm:base`, `gm:Robinhood Chain Testnet`) must stay intact
    // so clients can still resolve the interactive GM card after translation.
    regex: /\bgm:[A-Za-z0-9][\w-]*(?:\s+[A-Za-z0-9][\w-]*)*/gi,
    type: "gmCommand"
  },
  {
    // Standalone social greetings (GM / GN) — keep as-is; do not translate to
    // "günaydın" / "iyi geceler". Exclude `gm:` chain commands via (?!:).
    regex: /\b(?:gm|gn)\b(?!:)/gi,
    type: "greeting"
  },
  {
    regex: /@(?:[\w]+\/)?[\dA-Za-z]\w{0,25}/g,
    type: "mention"
  },
  {
    // The escaping backslash is part of the match: `\#tag` at the start of a
    // line is a literal hashtag in markdown (an unescaped one becomes a
    // heading), so it has to travel inside the token and come back glued to it.
    // Letters of every script: an ASCII-only class cut `#arkadaşlar` into a
    // token plus "şlar", which the model then translated as a stray word, and
    // left `#шифр` unprotected so it came back as `#cipher`.
    regex: /\\?#(?:0x[a-fA-F0-9]{40}|[\p{L}\p{N}][\p{L}\p{N}\p{M}_]{0,49})/gu,
    type: "hashtag"
  },
  {
    regex: /\$[A-Za-z][A-Za-z0-9]{0,49}/g,
    type: "hashtag"
  },
  {
    regex: /`[^`\n]+`/g,
    type: "inlineCode"
  },
  {
    // Custom emoji shortcodes (`:pink_blossom:`, escaped `:pink\_blossom:`).
    regex: /:(?:[a-z0-9_]|\\_)+?:/gi,
    type: "customEmoji"
  },
  {
    regex:
      /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/gu,
    type: "emoji"
  },
  {
    regex: BRAND_REGEX,
    type: "brand"
  },
  {
    // Product names written as one word with an inner capital ("BuildonBase",
    // "CoinGecko", "YouTube") are names in every language. Left as free text
    // the model invented a brand token for them, copying the `⟦B0|Base⟧`
    // example from the prompt; the token matched nothing in the source, the
    // segment was refused and its English came back, so the whole post was
    // refused as "partly untranslated". As a visible brand token
    // (`⟦B1|BuildonBase⟧`) the model can keep it and conjugate around it.
    regex: /(?<![\p{L}\p{N}_])[A-Z][a-z]+(?:[A-Z][a-z]*)+(?![\p{L}\p{N}_])/gu,
    type: "brand"
  },
  {
    regex: AMOUNT_REGEX,
    type: "amount"
  }
];

const PLACEHOLDER_PREFIX: Record<ProtectedMatch["type"], string> = {
  amount: "N",
  brand: "B",
  customEmoji: "S",
  emoji: "E",
  gmCommand: "G",
  greeting: "R",
  hashtag: "H",
  inlineCode: "C",
  mention: "M",
  url: "U"
};

/**
 * A placeholder token. A token may carry the text it stands for after a bar
 * (`⟦M0|@alice⟧`, `⟦B0|Base⟧`) so the model can see the word it is protecting
 * and conjugate around it: a token that hides "Base" entirely leaves no way to
 * know whether Turkish needs "Base'de" or "Base'da".
 */
const PLACEHOLDER_TOKEN_REGEX = /⟦([A-Za-z])(\d+)(?:\|([^⟧]*))?⟧/g;

/** The same pattern as a source for `String.prototype.replace`. */
const PLACEHOLDER_SCAN_REGEX = /⟦([A-Za-z])(\d+)(?:\|[^⟧]*)?⟧/g;

const LOCALE_HINTS: Record<string, string> = {
  de: `Use natural German idioms.
- Weekend greeting: "Schönes Wochenende" — NOT "Gutes Wochenende".
- Avoid false friends (e.g. "eventuell" ≠ "eventually").
- Prefer everyday vocabulary over bureaucratic register in social-media contexts.`,

  es: `Use natural Spanish.
- Weekend greeting: "Feliz fin de semana".
- Prefer LATAM-neutral phrasing unless context clearly indicates Spain (vosotros, voseo, leísmo).
- Avoid overly formal "usted" in casual social-media posts.
- Never use Spain slang in a neutral feed ("son unos cracks", "mola", "guay"): use neutral Spanish.`,

  fr: `Use natural French.
- Weekend greeting: "Bon week-end".
- Avoid anglicisms where French equivalents exist ("télécharger" not "downloader", "courriel" or "mail" not "email" in formal registers).
- Do not use ALLCAPS for emphasis; prefer italics convention (_mot_).`,

  id: `Use natural Indonesian (Bahasa Indonesia), not Malaysian Malay.
- Prefer "kamu" over "Anda" for casual tone in social-media posts.
- "Lo/gue" (Jakarta slang) is acceptable only if the source is clearly very informal.
- Avoid direct calques from English; use established Indonesian equivalents.`,

  ja: `Use short, natural social-media Japanese.
- Prefer hiragana/katakana over kanji where a casual register is appropriate.
- Avoid keigo (敬語) unless the source text is clearly formal.
- Weekend: "良い週末を" or "週末楽しんで" — NOT the overly formal "良い週末をお過ごしください".
- Emoticons and kaomoji are acceptable if present in the source.`,

  ms: `Use natural Malaysian Malay (Bahasa Melayu), not Indonesian.
- "boleh" is the Malaysian modal; do not reach for Indonesian "bisa".
- Prefer "awak" or "anda" per register; "kau" only when the source is very informal.
- Avoid Indonesian vocabulary (e.g. "kerana" not "karena", "sahaja" not "saja").`,

  ru: `Use natural Russian social-media tone.
- Weekend greeting: "Хороших выходных" — NOT "Хорошего уикенда".
- Avoid overly formal constructions; prefer colloquial где/что/как over formal equivalents.
- Maintain aspect correctness (perfective vs imperfective) especially for action verbs.`,

  ta: `Use natural Tamil social-media register.
- Modern written Tamil (செந்தமிழ்) with everyday vocabulary; avoid literary Sangam-style words.
- Keep tone marks of loanwords out; transliterate brand names in Tamil script only when the source does.
- Avoid Sanskritised officialese when a common Tamil word exists.`,

  tr: `Use natural Turkish idioms.
- Weekend: "İyi hafta sonları" or "Herkese iyi hafta sonları" — NOT the too-literal singular "iyi hafta sonu".
- Neutral greeting: "Merhaba" rather than "Selam" unless the source is very informal.
- Avoid overly formal suffixes such as "-iniz/-ınız" in casual social-media contexts.
- Common pitfall: do not translate "you guys / everyone" as "siz" alone; prefer "hepiniz" or "herkes".`,

  uk: `Use natural Ukrainian, not Russian.
- Avoid Russianisms ("участь" not "участие", "отримати" not "получить", "будь ласка" not "пожалуйста").
- Use "ви" for direct address in social-media posts.
- Apostrophe: use the correct form ("п'ять", "об'єкт") and never the Russian "ъ".`,

  vi: `Use natural Vietnamese.
- Maintain correct tone marks — do not drop diacritics even in short fragments.
- "TP. HCM" is the accepted short form for Ho Chi Minh City in casual writing.
- Prefer southern Vietnamese register unless the source signals northern style.`,

  zh: `Use natural Simplified Chinese (zh-Hans) unless Traditional is clearly indicated by context.
- Avoid word-for-word calques from English; use established Chinese social-media phrases.
- Informal intensifier: "超" (超棒、超好玩) is acceptable in casual posts.
- Do not insert spaces between Chinese characters and half-width punctuation.`
};

/**
 * Applies to every target language, so it lives outside the per-locale table.
 * The provider used to expand an acronym in French ("faites vos recherches")
 * and replace one with Chinese slang ("冲鸭"), which reads as a different post.
 */
const CRYPTO_JARGON_POLICY = `
- Crypto shorthand (LFG, DYOR, NFA, WAGMI, APE, HODL, frens) is community vocabulary: keep each term verbatim. Never expand it into a sentence and never swap it for local slang.
- Emoji, emoji shortcodes and cashtags keep their position and count.`;

export const getLocaleHints = (locale: string): string => {
  const localeHints = LOCALE_HINTS[locale];

  if (!localeHints) {
    return CRYPTO_JARGON_POLICY.trim();
  }

  return `${localeHints}${CRYPTO_JARGON_POLICY}`;
};

/**
 * Fully static system prompt. DeepSeek bills a cache-hit input token at ~1/50th
 * of a cache-miss token, but only for prefixes that match byte-for-byte from
 * token 0. Every request-specific value therefore lives in the user message:
 * the context excerpt, the per-job glossary, the register label and the brand
 * list are all fields there, never interpolated here.
 */
const TRANSLATION_SYSTEM_PROMPT = `
## ROLE
You are a professional social media translator.
The user message is a json object describing one translation job.
Translate every string of its "segments" array into the language named by its
"targetLanguage" field.

## RULES
1. Return exactly as many strings as the input "segments" array contains, in the
   same order. Only return a segment UNCHANGED when it is already written in the
   target language. Never copy a segment merely because it is dense with proper
   nouns, brand names, or ticker symbols — translate the prose around them.
   Always translate from the source text in "segments". Never translate from a
   translation: a cached or previously produced translation is not a source, and
   passing meaning through an intermediate language loses it at every step.

2. SEGMENT INTEGRITY:
   - Do NOT merge two segments into one entry.
   - Do NOT split one segment into multiple entries.
   - Each segment is exactly one paragraph or text block.

3. PLACEHOLDER PROTECTION (CRITICAL):
   - Tokens matching ⟦M0⟧ ⟦U0⟧ ⟦H0⟧ ⟦C0⟧ ⟦E0⟧ ⟦B0⟧ ⟦N0⟧ or any ⟦X{digit}⟧
     pattern are protected placeholders. Copy them character-for-character.
   - A token may carry the text it stands for after a vertical bar, as in
     ⟦M0|@alice⟧ or ⟦B0|Base⟧. Keep the whole token, bar and text included,
     exactly as written. That text is what tells you which suffix fits the word
     (⟦B0|Base⟧'de, not ⟦B0|Base⟧'da), so never drop it and never change it.
   - ⟦B…⟧ is a product/brand name and ⟦N…⟧ is an amount of money or points.
     They are NOT words: never translate, decline, reorder or inflect them.
   - Do NOT translate, paraphrase, reorder, or modify them in any way.
   - Every placeholder of a segment must appear in your translation of that
     segment exactly as many times as in the source.
   - Keep each placeholder on the SAME LINE as in the source text.
   - Keep a space or newline before hashtag/cashtag placeholders.
     WRONG: "word.⟦H0⟧"  RIGHT: "word. ⟦H0⟧"
   - WRONG: treating "⟦E0⟧" as an emoji and replacing it
   - RIGHT:  copying "⟦E0⟧" exactly
   - WRONG: "Merhaba Kullanıcı Ödülleri" for "⟦B0⟧"
   - RIGHT:  "⟦B0⟧"

4. Preserve internal newlines within each segment. Do NOT flatten a multi-line
   segment into a single line, and do NOT add new line breaks.

5. Preserve markdown formatting exactly:
   **bold**, _italic_, - bullet lists, 1. numbered lists, > blockquotes.

6. Use natural, idiomatic social-media phrasing — not formal or literal
   translation.

7. When the user message carries a "styleHints" field, follow it.

8. When the user message carries a "doNotTranslate" field, keep every listed
   term verbatim, including its original casing and internal spacing. Some
   entries look like greetings but are product names ("Hey User Rewards",
   "Hey Points"). Bare greetings ("Hey everyone", "gm") are prose and must be
   translated normally.

9. When the user message carries a "note" field, follow it. The note
   "retranslate" means the listed segments were copied verbatim by an earlier
   attempt: translate the parts of them that are not already in the target
   language. A segment copied again is a failure.

10. CONTEXT: when the user message carries "context", it is the post this one
    replies to or quotes. Read it only to understand what the segments refer to
    ("yep", "this", "sounds like a W to me"). Never translate the context, never
    include it in the output, and never let it change who is speaking. When a
    job inside "jobs" carries its own "context", the same applies to that job.

11. INDEPENDENT JOBS: when the user message carries "jobs", its "segments" array
    spans several separate posts. Each entry of "jobs" describes one post and
    covers the next "segmentCount" segments. Translate every job from its own
    text only: never let one job's tone, vocabulary, pronouns, placeholders or
    source language leak into another, and never merge, split or reorder jobs.
    Each job is independent.

12. GLOSSARY: when the user message carries "glossary", apply it to this text.
    "keep" — write the term exactly as given, in its original casing.
    "translate" — use its "rendering" exactly as written, every time.
    "adapt" — keep the given root and add the target language's own endings.
    An entry's "note" overrides the general rule for that term.

13. REGISTER: when the user message carries "register" (or a job inside "jobs"
    does):
    "casual" — informal singular address, everyday words, no honorifics.
    "announcement" — a project speaking to a crowd: formal or plural address, no
      slang, and keep structural words such as "Update" or "Official".
    "question" — the post asks something: keep it a question, keep it informal,
      and do not answer it.

14. MIXED POSTS: a segment may already contain a sentence in the target
    language. Leave that sentence exactly as written and translate only the
    rest.

15. Do not censor, soften or explain. Keep profanity and insults at the
    strength of the source, never add a clarification or a note, never drop a
    claim, and never add information the source does not contain.

16. SOURCE TYPOS: the author may misspell a word, or write a word that sounds
    right but means another thing. Translate the meaning the author intended,
    never the literal word: "BIG BRAKING NEWS" is a breaking-news headline, not
    a report about vehicle brakes, and "sneak peak" is a sneak peek. Write the
    intended phrase in the target language; never carry the typo over, never
    point it out and never add a correction note.
    When the user message carries "typos", each entry's "found" text means its
    "intended" reading.

17. PART OF A LONGER POST: when the user message carries "surroundingText", your
    "segments" are one part of that longer post, translated separately for
    speed. Read "surroundingText" only to stay consistent with the rest: render
    a repeated name, slogan, term or acronym the same way it reads in context,
    keep one tone and one form of address, and resolve references to other
    parts. Never translate it and never include it in the output.

## OUTPUT FORMAT
Return ONLY valid json, with no preamble and no markdown code fences.
"segments" must contain exactly as many items as the input "segments" array.
Set "sourceLocale" to the primary language of the SOURCE text as a BCP-47 tag
("en", "pt-BR", "ko", "zh-Hans"). Any language is allowed here, not only the
13 UI locales; use null when the source language cannot be identified.

When the user message carries "jobs", the "segments" array spans several posts:
return "sourceLocales" with one BCP-47 tag per entry of "jobs", in the same
order. Never reuse one language for the whole array when the posts are in
different languages.
   WRONG: {"segments":[...],"sourceLocales":["zh"]}   (three jobs, one tag)
   RIGHT: {"segments":[...],"sourceLocales":["zh","ja","ko"]}

EXAMPLE json OUTPUT:
{"segments":["first translated segment","second translated segment"],"sourceLocale":"en"}
EXAMPLE packed OUTPUT:
{"segments":["a","b","c"],"sourceLocale":"ru","sourceLocales":["ru","ja","ta"]}
`.trim();

export const buildTranslationSystemPrompt = (): string =>
  TRANSLATION_SYSTEM_PROMPT;
/**
 * One entry per post in a packed call. A packed request used to carry only a
 * count per job, so nothing said where a job ended beyond arithmetic — and one
 * post's tone, glossary and context bled into the next. Naming each job keeps
 * them apart and lets a job carry its own reply context.
 */
export interface TranslationJobDescriptor {
  /** Only when this job replies to or quotes another post. */
  context?: string;
  register?: TranslationRegister;
  /** Segments this job occupies in the request's `segments` array. */
  segmentCount: number;
  /** Typos this job's own text contains, with the reading each one meant. */
  typos?: SourceTypoHint[];
}

export interface TranslationJobExtra {
  /**
   * The whole post, when these segments are one part of it sent on their own
   * (parallel chunks, sentence pieces). Read for consistency, never translated.
   */
  surroundingText?: string;
  /** First ~200 chars of the post a job replies to or quotes. */
  context?: string | null;
  /** One context per job, aligned with `jobs`. */
  contexts?: (string | null | undefined)[];
  /** Product names the provider must keep verbatim. */
  doNotTranslate?: string[];
  /** Terms present in this text, with the policy for each. */
  glossary?: GlossaryEntry[];
  /** Job boundaries and per-job descriptors for a packed call. */
  jobs?: TranslationJobDescriptor[];
  /** One entry per job, in `segments` order, so the model can label each post. */
  jobSegmentCounts?: number[];
  /** Tone of a single-job request. */
  register?: TranslationRegister;
  /** Typos this text contains, paired with the reading each one meant. */
  typos?: SourceTypoHint[];
}

/** A reply is understood from the post it answers, not from more of it. */
export const MAX_CONTEXT_CHARS = 200;

export const truncateTranslationContext = (
  context: string | null | undefined
): string | undefined => {
  const trimmed = context?.trim();

  if (!trimmed) {
    return undefined;
  }

  if (trimmed.length <= MAX_CONTEXT_CHARS) {
    return trimmed;
  }

  // Cut on a word boundary so the excerpt never ends mid-word.
  const clipped = trimmed.slice(0, MAX_CONTEXT_CHARS);
  const lastSpace = clipped.lastIndexOf(" ");

  return `${(
    lastSpace > MAX_CONTEXT_CHARS * 0.6 ? clipped.slice(0, lastSpace) : clipped
  ).trimEnd()}…`;
};

export const buildTranslationUserMessage = (
  targetLanguage: string,
  targetLocale: string,
  segments: string[],
  note?: string,
  extra?: TranslationJobExtra
): string => {
  const styleHints = getLocaleHints(targetLocale);
  const doNotTranslate = extra?.doNotTranslate?.filter(Boolean) ?? [];
  const jobSegmentCounts = extra?.jobSegmentCounts ?? [];
  const jobs = extra?.jobs ?? [];
  const glossary = extra?.glossary ?? [];
  const context = truncateTranslationContext(extra?.context);
  const typos = extra?.typos ?? [];
  const isPacked = jobSegmentCounts.length > 1;

  // Field order is the provider cache key. DeepSeek bills input it has seen
  // before, byte for byte from the start, at a fraction of the price. The
  // fields that are the same for every post in one language (target, style
  // hints: a few hundred characters) used to come after the post text, so
  // they were paid in full on every call. They now follow the static system
  // prompt directly and are cached per language; post-specific fields come
  // after them.
  return JSON.stringify({
    targetLanguage,
    targetLocale,
    ...(styleHints ? { styleHints } : {}),
    segmentCount: segments.length,
    segments,
    ...(isPacked && jobs.length ? { jobs } : {}),
    ...(!isPacked && extra?.register ? { register: extra.register } : {}),
    ...(!isPacked && context ? { context } : {}),
    ...(!isPacked && extra?.surroundingText
      ? { surroundingText: extra.surroundingText }
      : {}),
    ...(!isPacked && typos.length ? { typos } : {}),
    ...(glossary.length ? { glossary } : {}),
    ...(doNotTranslate.length ? { doNotTranslate } : {}),
    ...(note ? { note } : {})
  });
};

/**
 * Output tokens per input character, by what the model has to write.
 *
 * One Han or kana character carries a word's worth of meaning, so it comes back
 * as one to two tokens of English or German; a Latin-letter budget cut a
 * 977-character Chinese post off mid-sentence (`finish_reason: length`), the
 * JSON never closed, and the post could not translate at all. Tamil and the
 * Cyrillic languages tokenise into far shorter pieces than English, so their
 * outputs need more tokens for the same text.
 */
const DENSE_SCRIPT_CHAR_REGEX = /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/gu;
const TOKENS_PER_DENSE_CHAR = 2;
const TOKENS_PER_OTHER_CHAR = 1 / 2.5;
const TARGET_TOKEN_FACTOR: Readonly<Record<string, number>> = {
  ru: 1.3,
  ta: 2.5,
  uk: 1.3
};

/**
 * Caps generation so a derailed response can never run to the model's 384K
 * output ceiling, while leaving every honest translation room to finish. Takes
 * the user message (or, from older callers, its length).
 */
export const resolveMaxTokens = (
  input: string | number,
  targetLocale?: string
): number => {
  const text = typeof input === "string" ? input : null;
  const totalChars = Math.max(0, text?.length ?? (input as number));
  const denseChars = text
    ? (text.match(DENSE_SCRIPT_CHAR_REGEX)?.length ?? 0)
    : 0;
  const estimate =
    denseChars * TOKENS_PER_DENSE_CHAR +
    (totalChars - denseChars) * TOKENS_PER_OTHER_CHAR;
  const factor = (targetLocale && TARGET_TOKEN_FACTOR[targetLocale]) || 1;

  return Math.min(12_288, Math.ceil(estimate * factor) + 256);
};

export const TRANSLATION_PACK_MAX_JOBS = 6;
export const TRANSLATION_PACK_MAX_CHARS_EACH = 400;
export const TRANSLATION_PACK_MAX_CHARS_TOTAL = 1400;

export const canPackTranslationJob = (content: string): boolean =>
  content.length <= TRANSLATION_PACK_MAX_CHARS_EACH && !content.includes("```");

export const chunkPackableTranslationJobs = <T>(
  jobs: T[],
  getContent: (job: T) => string
): T[][] => {
  const chunks: T[][] = [];
  let current: T[] = [];
  let currentChars = 0;

  for (const job of jobs) {
    const content = getContent(job);
    const nextChars = currentChars + content.length;

    if (
      current.length > 0 &&
      (current.length >= TRANSLATION_PACK_MAX_JOBS ||
        nextChars > TRANSLATION_PACK_MAX_CHARS_TOTAL)
    ) {
      chunks.push(current);
      current = [];
      currentChars = 0;
    }

    current.push(job);
    currentChars += content.length;
  }

  if (current.length) {
    chunks.push(current);
  }

  return chunks;
};

/**
 * Splits jobs into provider-call packs by target language and size.
 *
 * Source language deliberately plays no part: a packed response labels every job
 * (`sourceLocales`), so a mixed-language pack is safe and keeps the call count
 * down. Grouping by detected source used to look tidy but fragmented packs on
 * the first uncertain detection.
 */
export const groupPackableTranslationJobs = <T>(
  jobs: T[],
  getContent: (job: T) => string,
  getLocale: (job: T) => string
): { packs: T[][]; solos: T[] } => {
  const solos: T[] = [];
  const packableByLocale = new Map<string, T[]>();

  for (const job of jobs) {
    if (!canPackTranslationJob(getContent(job))) {
      solos.push(job);
      continue;
    }

    const locale = getLocale(job);
    const list = packableByLocale.get(locale);

    if (list) {
      list.push(job);
      continue;
    }

    packableByLocale.set(locale, [job]);
  }

  const packs: T[][] = [];

  for (const localeJobs of packableByLocale.values()) {
    for (const chunk of chunkPackableTranslationJobs(localeJobs, getContent)) {
      if (chunk.length === 1) {
        solos.push(chunk[0]);
        continue;
      }

      packs.push(chunk);
    }
  }

  return { packs, solos };
};

export const parseTranslationResponse = (
  raw: string,
  expectedCount: number,
  expectedJobCount?: number
): TranslationResponse | null => {
  let parsed: unknown;

  try {
    parsed = JSON.parse(raw.replace(/```json|```/g, "").trim());
  } catch {
    return null;
  }

  const segments = (parsed as { segments?: unknown })?.segments;

  if (!Array.isArray(segments) || segments.length !== expectedCount) {
    return null;
  }

  if (segments.some((segment) => typeof segment !== "string")) {
    return null;
  }

  const rawSourceLocales = (parsed as { sourceLocales?: unknown })
    ?.sourceLocales;
  const sourceLocales =
    Array.isArray(rawSourceLocales) && rawSourceLocales.length > 0
      ? rawSourceLocales.map((locale) => normalizeSourceLocale(locale))
      : undefined;

  // A packed reply has to label every job. A short or long array cannot be
  // mapped back onto the jobs, so the caller falls back to per-job calls
  // instead of guessing an order that would mislabel a post.
  if (expectedJobCount && expectedJobCount > 1) {
    if (!sourceLocales || sourceLocales.length !== expectedJobCount) {
      return {
        segments: (segments as string[]).map((segment) =>
          sanitizeUnpairedSurrogates(segment)
        ),
        sourceLocale: normalizeSourceLocale(
          (parsed as { sourceLocale?: unknown })?.sourceLocale
        )
      };
    }
  }

  return {
    segments: (segments as string[]).map((segment) =>
      sanitizeUnpairedSurrogates(segment)
    ),
    sourceLocale: normalizeSourceLocale(
      (parsed as { sourceLocale?: unknown })?.sourceLocale
    ),
    ...(sourceLocales
      ? { sourceLocales: sourceLocales.map((locale) => locale ?? "") }
      : {})
  };
};

export const logTranslationUsage = (payload: TranslationUsageLog): void => {
  console.log(`[translate-usage] ${JSON.stringify(payload)}`);
};

const overlaps = (left: ProtectedMatch, right: ProtectedMatch): boolean =>
  left.start < right.end && right.start < left.end;

const collectProtectedMatches = (text: string): ProtectedMatch[] => {
  const matches: ProtectedMatch[] = [];

  for (const pattern of PROTECTION_PATTERNS) {
    pattern.regex.lastIndex = 0;

    for (const match of text.matchAll(pattern.regex)) {
      if (match.index === undefined) {
        continue;
      }

      if (pattern.validate && !pattern.validate(match[0])) {
        continue;
      }

      matches.push({
        end: match.index + match[0].length,
        start: match.index,
        type: pattern.type,
        value: match[0]
      });
    }
  }

  matches.sort((left, right) => {
    if (left.start !== right.start) {
      return left.start - right.start;
    }

    return right.end - left.end;
  });

  const selected: ProtectedMatch[] = [];

  for (const match of matches) {
    if (selected.some((existing) => overlaps(existing, match))) {
      continue;
    }

    selected.push(match);
  }

  return selected.sort((left, right) => left.start - right.start);
};

/**
 * Long enough for a handle or a one-word brand, short enough that repeating it
 * in the reply stays cheaper than the mistranslation it prevents.
 */
const VISIBLE_CONTENT_MAX_CHARS = 24;

/**
 * Mentions and brands are the placeholders a suffix attaches to. Sending the
 * bare token hid the word from the model, so Turkish harmony and Slavic case
 * endings could only be guessed — `Base'de` and `Base'da` were a coin flip.
 * Emoji, links, tags and amounts are self-contained and stay opaque.
 */
/**
 * Target languages that put no ending, case or agreement on a name, so the
 * visible text gives the model nothing to inflect and is paid twice for no
 * gain: once as input, once again as output when the model copies the token.
 * Spanish, French and Portuguese are left out on purpose: a person's name can
 * still decide gender agreement there.
 */
const BARE_TOKEN_LOCALES: ReadonlySet<string> = new Set([
  "en",
  "id",
  "ja",
  "ms",
  "vi",
  "zh",
  "zh-hant"
]);

const visibleContentSuffix = (
  type: ProtectedMatch["type"],
  value: string,
  targetLocale?: string
): string => {
  if (type !== "mention" && type !== "brand") {
    return "";
  }

  if (targetLocale && BARE_TOKEN_LOCALES.has(targetLocale)) {
    return "";
  }

  if (value.length > VISIBLE_CONTENT_MAX_CHARS) {
    return "";
  }

  if (value.includes("|") || value.includes("⟧")) {
    return "";
  }

  return `|${value}`;
};

export const extractPlaceholders = (
  text: string,
  targetLocale?: string
): PlaceholderState => {
  const safeText = sanitizeUnpairedSurrogates(text);
  const matches = collectProtectedMatches(safeText);

  if (!matches.length) {
    return { placeholders: new Map(), text: safeText };
  }

  const placeholders = new Map<string, string>();
  const counters: Record<ProtectedMatch["type"], number> = {
    amount: 0,
    brand: 0,
    customEmoji: 0,
    emoji: 0,
    gmCommand: 0,
    greeting: 0,
    hashtag: 0,
    inlineCode: 0,
    mention: 0,
    url: 0
  };

  let cursor = 0;
  const parts: string[] = [];

  for (const match of matches) {
    if (match.start > cursor) {
      parts.push(safeText.slice(cursor, match.start));
    }

    const prefix = PLACEHOLDER_PREFIX[match.type];
    const token = `⟦${prefix}${counters[match.type]}${visibleContentSuffix(
      match.type,
      match.value,
      targetLocale
    )}⟧`;
    counters[match.type] += 1;
    placeholders.set(token, match.value);
    parts.push(token);
    cursor = match.end;
  }

  if (cursor < safeText.length) {
    parts.push(safeText.slice(cursor));
  }

  return {
    placeholders,
    text: parts.join("")
  };
};

/**
 * A brand beside a word still needs the gap the model dropped ("5GHO"), but
 * punctuation already separates it: "GHO," is correct as-is. `&` and `\\` glue a
 * tag to the text on purpose (`AT&T#news`, the markdown escape in `\#tag`), so
 * neither may gain a space.
 */
const requiresGap = (prefix: string, value: string): boolean => {
  const previous = prefix.at(-1);

  if (previous === undefined || previous === "&" || previous === "\\") {
    return false;
  }

  if (/\s/.test(previous)) {
    return false;
  }

  if (value.startsWith("#") || value.startsWith("$")) {
    return true;
  }

  return /^[\p{L}\p{N}]/u.test(value) && /[\p{L}\p{N}]/u.test(previous);
};

/**
 * Turns the tokens back into the text they stand for.
 *
 * Tokens are matched by id, not by their full spelling: the model may copy
 * `⟦M0|@alice⟧` or shorten it to `⟦M0⟧`, and both restore to `@alice`. What it
 * may not do is rewrite the visible text — that is checked in
 * `hasIdenticalPlaceholders`, where a changed word is a real corruption rather
 * than a formatting choice.
 */
export const restorePlaceholders = (
  text: string,
  placeholders: Map<string, string>
): string => {
  const valueById = new Map<string, string>();

  for (const [token, value] of placeholders) {
    const barIndex = token.indexOf("|");
    const id = barIndex === -1 ? token.slice(1, -1) : token.slice(1, barIndex);

    valueById.set(id, value);
  }

  let restored = "";
  let cursor = 0;
  PLACEHOLDER_SCAN_REGEX.lastIndex = 0;

  for (const match of text.matchAll(PLACEHOLDER_SCAN_REGEX)) {
    const start = match.index ?? 0;
    const value = valueById.get(`${match[1]}${match[2]}`);

    restored += text.slice(cursor, start);
    restored +=
      value === undefined
        ? match[0]
        : `${requiresGap(restored, value) ? " " : ""}${value}`;
    cursor = start + match[0].length;
  }

  restored += text.slice(cursor);

  return sanitizeUnpairedSurrogates(restored);
};

const NAMED_HTML_ENTITIES: Record<string, string> = {
  amp: "&",
  apos: "'",
  gt: ">",
  lt: "<",
  nbsp: " ",
  quot: '"'
};

const codePointFromEntityNumber = (match: string, code: number): string => {
  if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) {
    return match;
  }

  // Lone surrogates are not valid text and break downstream encoding.
  if (code >= 0xd800 && code <= 0xdfff) {
    return "";
  }

  try {
    return String.fromCodePoint(code);
  } catch {
    return match;
  }
};

/**
 * Decodes the HTML entities social/RSS content carries so two spellings of the
 * same text compare equal (`&#8217;` vs `’`), and so the provider never has to
 * carry an entity through a word. Also rejoins the spaced entity (`& #8217;`)
 * that builds before structure-v9 wrote into translations.
 */
export const decodeHtmlEntityText = (value: string): string => {
  if (typeof value !== "string" || !value.includes("&")) {
    return value;
  }

  return value
    .replace(/&\s*(?:amp\s*;)?\s*#(x?[\da-f]+);/gi, "&#$1;")
    .replace(/&#x([\da-f]+);/gi, (match, hex) =>
      codePointFromEntityNumber(match, Number.parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (match, dec) =>
      codePointFromEntityNumber(match, Number.parseInt(dec, 10))
    )
    .replace(
      /&([a-z][a-z\d]{1,31});/gi,
      (match, name) => NAMED_HTML_ENTITIES[name.toLowerCase()] ?? match
    );
};

/**
 * Entity- and layout-insensitive text used for equality checks.
 *
 * Whitespace is collapsed because the pipeline itself rewrites it: a soft line
 * break inside a block is joined into a space, and a model that copies the text
 * back then returns `headline url` for a source of `headline\nurl`. An exact
 * comparison missed that, so a copied post was served — and labelled — as a
 * translation. No real translation of another language collapses to the source
 * this way.
 */
export const normalizeComparableText = (value: unknown): string =>
  decodeHtmlEntityText(sanitizeUnpairedSurrogates(String(value ?? "")))
    .replace(/\s+/g, " ")
    .trim();

/**
 * True when a translation is really just the source text — a degraded run or a
 * stale row, not a translation. Such content must never read as translated.
 */
export const isTranslationEqualToSource = (
  translated: string,
  source: string
): boolean =>
  normalizeComparableText(translated) === normalizeComparableText(source);

export const splitFencedCodeBlocks = (text: string): MarkdownBlock[] => {
  const blocks: MarkdownBlock[] = [];
  let lastIndex = 0;

  FENCED_CODE_REGEX.lastIndex = 0;

  for (const match of text.matchAll(FENCED_CODE_REGEX)) {
    if (match.index === undefined) {
      continue;
    }

    if (match.index > lastIndex) {
      blocks.push({
        type: "text",
        value: text.slice(lastIndex, match.index)
      });
    }

    blocks.push({
      type: "code",
      value: match[0]
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    blocks.push({
      type: "text",
      value: text.slice(lastIndex)
    });
  }

  if (!blocks.length) {
    blocks.push({
      type: "text",
      value: text
    });
  }

  return blocks;
};

const isSpacerMarkdownBlock = (value: string): boolean =>
  value.replace(/[\u200B\uFEFF\s]/g, "").length === 0;

export const parseStructureSegments = (content: string): StructureSegment[] => {
  const segments: StructureSegment[] = [];
  const separatorPattern = /\n\n+/g;
  let lastIndex = 0;

  for (const match of content.matchAll(separatorPattern)) {
    if (match.index === undefined) {
      continue;
    }

    if (match.index > lastIndex) {
      segments.push({
        type: "text",
        value: content.slice(lastIndex, match.index)
      });
    }

    segments.push({
      type: "separator",
      value: match[0]
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    segments.push({
      type: "text",
      value: content.slice(lastIndex)
    });
  }

  if (segments.length === 0) {
    segments.push({
      type: "text",
      value: content
    });
  }

  return segments;
};

interface TranslationPlan {
  pieces: ContentPiece[];
  segmentsToTranslate: string[];
}

/**
 * A line that carries markdown structure: dropping its break would merge it
 * into the previous line and change what the renderer does with it.
 * Unicode dashes count too. Posts use them as list markers, and `remark-breaks`
 * still turns that newline into a line break even though remark does not parse
 * `—` as a markdown list.
 */
const STRUCTURAL_LINE_REGEX = /^\s*(?:[-*+•–—‒―−⁃>|]|\d+[.)]|#|@|\\|```)/;

const endsWithHardBreak = (line: string): boolean =>
  /\s{2,}$/.test(line) || line.endsWith("\\");

/**
 * A line that starts with a link is a link line, not a wrapped sentence.
 *
 * `remark-breaks` renders the newline the author typed, so joining it put the
 * URL in the middle of the translated sentence — a news post came back as
 * "…ortaklar yaklaşık $3B https://nftevening.com/… dondurdu". The link keeps its
 * own line, and the block that holds nothing but the link travels verbatim.
 */
const LINK_LINE_REGEX =
  /^\s*(?:https?:\/\/|www\.|\S+\.\p{L}{2,}(?:[/?#]|\s|$))/iu;

/**
 * A previous line this long, continued by a lowercase word, is a hard wrap of
 * one sentence. Shorter lines are an Enter: posts and comments both render
 * that newline, so the translation has to keep it.
 */
const SOFT_WRAP_MIN_LENGTH = 48;

const continuesWrappedSentence = (line: string): boolean =>
  /^\s*\p{Ll}/u.test(line);

/**
 * Joins the soft line breaks inside a block into spaces.
 *
 * Authors hard-wrap long prose at whatever width they typed, and `remark-breaks`
 * renders every one of those newlines as a `<br>`. A provider cannot reproduce
 * that exact wrapping in another language, so the usual outcome — a translated
 * paragraph that re-wraps — failed the newline check and the segment shipped as
 * its source text, which is how posts ended up half translated. Structural
 * lines (lists, quotes, headings, tag runs, code fences), hard breaks, and
 * short Enter-separated lines keep their newlines, so what remains is worth
 * checking.
 */
/**
 * A capitalised line after a long line that stops mid-sentence (lowercase
 * letter, no punctuation) is still most likely one wrapped sentence: Malay and
 * Indonesian government posts write service names in Title Case
 * ("…Perkhidmatan Perubatan\nTradisional & Komplementari…"). The source keeps
 * that break, but a translation that joins it is not broken.
 */
const mayContinueWrappedSentence = (
  previousLine: string,
  nextLine: string
): boolean =>
  previousLine.trim().length >= SOFT_WRAP_MIN_LENGTH &&
  /\p{Ll}$/u.test(previousLine.trimEnd()) &&
  /^\s*\p{Lu}/u.test(nextLine);

/**
 * Newlines a translation of `value` has to keep: every break except the ones
 * `mayContinueWrappedSentence` allows a translation to join.
 */
export const countRequiredInternalNewlines = (value: string): number => {
  const lines = value.split("\n");
  let required = 0;

  for (let index = 1; index < lines.length; index += 1) {
    const previousLine = lines[index - 1];
    const nextLine = lines[index];
    const joinable =
      !endsWithHardBreak(previousLine) &&
      nextLine.trim() !== "" &&
      !STRUCTURAL_LINE_REGEX.test(nextLine) &&
      !LINK_LINE_REGEX.test(nextLine) &&
      (continuesWrappedSentence(nextLine)
        ? previousLine.trim().length >= SOFT_WRAP_MIN_LENGTH
        : mayContinueWrappedSentence(previousLine, nextLine));

    if (!joinable) {
      required += 1;
    }
  }

  return required;
};

/**
 * Text copied out of X wraps each mention in markdown hard breaks: the handle
 * sits alone on its line, "menggarap \\\n@Humanityprot\\\n dengan baik". The
 * breaks are layout from the source site, not the author's structure, and a
 * translation that reorders the sentence cannot keep both of them, so every
 * such post was rejected for "losing" a line. The handle is put back inline.
 */
const WRAPPED_MENTION_REGEX = /[ \t]*\\\n(@[\w./-]+)\\\n[ \t]*/g;

export const unwrapSoftLineBreaks = (input: string): string => {
  if (!input.includes("\n")) {
    return input;
  }

  const value = input.replace(WRAPPED_MENTION_REGEX, " $1 ");

  const lines = value.split("\n");
  let result = lines[0];

  for (let index = 1; index < lines.length; index += 1) {
    const previousLine = lines[index - 1];
    const nextLine = lines[index];
    const keepsBreak =
      endsWithHardBreak(previousLine) ||
      !nextLine.trim() ||
      STRUCTURAL_LINE_REGEX.test(nextLine) ||
      LINK_LINE_REGEX.test(nextLine) ||
      previousLine.trim().length < SOFT_WRAP_MIN_LENGTH ||
      !continuesWrappedSentence(nextLine);

    result += keepsBreak ? `\n${nextLine}` : ` ${nextLine.trimStart()}`;
  }

  return result;
};

/**
 * True only for a genuinely mixed post: at least one block is already in the
 * reader's language and at least one is not. A post that is entirely in the
 * reader's language is not split — that request is a confirmLanguage one, and
 * the model, not a heuristic, should say there is nothing to translate.
 */
interface PlannedBlock {
  /** True when this block already reads as the target language. */
  inTargetLocale: boolean;
  placeholders: Map<string, string>;
  /** Original block text, kept byte for byte for a passthrough. */
  raw: string;
  /** Tokenised text that would be sent to the provider. */
  text: string;
}

/**
 * Puts a space back at a sentence boundary the author never typed.
 *
 * Posts arrive with sentences glued together ("…this bird?Does anyone know…"),
 * and the model mirrors that shape: a correct Turkish translation came back as
 * "…bilen var mı?Bu kuşun…", which reads as one broken sentence. Only `?` and
 * `!` are split: a period is ambiguous (`U.S.A`, `e.g.`) and would corrupt real
 * text, while a glued question or exclamation has no other meaning. Runs on the
 * tokenised text, so a URL's `?page=` or a handle can never be touched.
 */
const SENTENCE_GLUE_REGEX = /([?!])(?=\p{L})/gu;
const NUMBERED_LIST_GLUE_REGEX = /(^|\n)(\d+\.)(?=\p{L})/gu;

const splitGluedSentences = (text: string): string =>
  text
    .replace(SENTENCE_GLUE_REGEX, "$1 ")
    .replace(NUMBERED_LIST_GLUE_REGEX, "$1$2 ");

/**
 * True when a translation kept the source's missing space after a sentence
 * boundary. Rows written before `splitGluedSentences` existed render as one
 * broken sentence, so they are re-translated instead of served.
 */
export const hasGluedSentences = (translated: string): boolean =>
  // A link's query string ("…/status/1?s=46&t=…") is not a sentence boundary;
  // counting it kept every post with an X link out of the cache.
  /[?!](?=\p{L})/u.test(translated.replace(/https?:\/\/\S+/giu, " "));

const buildTranslationPlan = (
  content: string,
  targetLocale?: string
): TranslationPlan => {
  const structureSegments = parseStructureSegments(content);
  const entries: Array<
    { blocks: PlannedBlock[]; type: "group" } | { type: "code"; value: string }
  > = [];

  for (const segment of structureSegments) {
    if (segment.type === "separator") {
      entries.push({ type: "code", value: segment.value });
      continue;
    }

    const blocks: PlannedBlock[] = [];

    for (const block of splitFencedCodeBlocks(segment.value)) {
      if (block.type === "code") {
        entries.push({ type: "code", value: block.value });
        continue;
      }

      // Sentence glue is repaired on the tokenised text so a URL's `?page=`
      // can never be touched: it is already inside a token.
      const { placeholders, text: tokenised } = extractPlaceholders(
        unwrapSoftLineBreaks(block.value),
        targetLocale
      );
      const text = splitGluedSentences(tokenised);

      if (!text.trim() || isSpacerMarkdownBlock(text)) {
        // Spacers and wrappers ship verbatim; keep the original block so the
        // response matches the source byte for byte.
        entries.push({ type: "code", value: block.value });
        continue;
      }

      if (!/\p{L}/u.test(text.replace(/⟦[^⟧]*⟧/g, ""))) {
        // Nothing but tokens (a lone link, a bare amount): there is no prose to
        // translate, and sending it only invites the model to move it into the
        // neighbouring sentence.
        entries.push({ type: "code", value: block.value });
        continue;
      }

      blocks.push({
        inTargetLocale: Boolean(
          targetLocale &&
            hasTranslatableText(block.value) &&
            looksLikeTargetLocale(block.value, targetLocale)
        ),
        placeholders,
        raw: block.value,
        text
      });
    }

    if (!blocks.length) {
      continue;
    }

    entries.push({ blocks, type: "group" });
  }

  // The decision is per post, not per paragraph: a two-paragraph post whose
  // first paragraph is foreign is mixed, so the second one is kept as written.
  // A post whose every paragraph is already in the reader's language is not
  // mixed at all — that request is a confirmLanguage one, and the model should
  // be the one to answer it.
  const plannedBlocks = entries.flatMap((entry) =>
    entry.type === "group" ? entry.blocks : []
  );

  if (
    plannedBlocks.length &&
    plannedBlocks.every((block) => block.inTargetLocale)
  ) {
    for (const block of plannedBlocks) {
      block.inTargetLocale = false;
    }
  }

  const pieces: ContentPiece[] = [];
  const segmentsToTranslate: string[] = [];

  for (const entry of entries) {
    if (entry.type === "code") {
      pieces.push({ kind: "code", value: entry.value });
      continue;
    }

    for (const block of entry.blocks) {
      if (block.inTargetLocale) {
        pieces.push({ kind: "code", value: block.raw });
        continue;
      }

      const translatableIndex = segmentsToTranslate.length;
      segmentsToTranslate.push(block.text);
      pieces.push({
        kind: "translatable",
        placeholders: block.placeholders,
        translatableIndex
      });
    }
  }

  return { pieces, segmentsToTranslate };
};

const countInternalNewlines = (value: string): number =>
  (value.match(/\n/g) ?? []).length;

/**
 * A stored translation that joined list lines this pipeline keeps. Unicode dash
 * markers used to be unwrapped into spaces, so those rows have to be translated
 * again. A translation with at least as many newlines as the preserved source
 * is left alone.
 */
export const hasCollapsedListLines = (
  translated: string,
  source: string
): boolean => {
  if (!source.includes("\n")) {
    return false;
  }

  return (
    countRequiredInternalNewlines(unwrapSoftLineBreaks(source)) >
    countInternalNewlines(translated)
  );
};

interface PlaceholderUsage {
  count: number;
  /** Visible text the model sent for each occurrence, when it kept the bar. */
  contents: string[];
}

const parsePlaceholderUsage = (
  value: string
): Map<string, PlaceholderUsage> => {
  const usage = new Map<string, PlaceholderUsage>();

  PLACEHOLDER_TOKEN_REGEX.lastIndex = 0;

  for (const match of value.matchAll(PLACEHOLDER_TOKEN_REGEX)) {
    const id = `${match[1]}${match[2]}`;
    const existing = usage.get(id);

    if (existing) {
      existing.count += 1;

      if (match[3] !== undefined) {
        existing.contents.push(match[3]);
      }

      continue;
    }

    usage.set(id, {
      contents: match[3] === undefined ? [] : [match[3]],
      count: 1
    });
  }

  return usage;
};

const normalizePlaceholderContent = (value: string): string =>
  value.trim().replace(/\s+/g, " ").toLowerCase();

const placeholderId = (token: string): string => {
  const barIndex = token.indexOf("|");

  return barIndex === -1 ? token.slice(1, -1) : token.slice(1, barIndex);
};

const countOccurrences = (value: string, needle: string): number => {
  if (!needle) {
    return 0;
  }

  let count = 0;
  let index = value.indexOf(needle);

  while (index !== -1) {
    count += 1;
    index = value.indexOf(needle, index + needle.length);
  }

  return count;
};

/**
 * Handles and brand words are visible inside their own token (`⟦M0|@hey⟧`,
 * `⟦B0|Lens⟧`), so the provider may paste the word back instead of the token —
 * `@hey` is in front of it in the source, and "Lens" is the word it must keep.
 * The restored text is identical either way, so this is not corruption; the
 * token count check rejected it, the segment fell back to its source text and
 * the post read half translated. Only tokens whose text is not prose (links,
 * tags, code, emoji, amounts) have to travel as tokens.
 */
const INLINEABLE_PLACEHOLDER_PREFIXES = ["B", "M"];

const isInlineablePlaceholder = (token: string): boolean =>
  token.includes("|") &&
  INLINEABLE_PLACEHOLDER_PREFIXES.includes(token.charAt(1));

const preservesInlinedPlaceholders = (
  original: string,
  translated: string,
  placeholders: Map<string, string>
): boolean => {
  const expected = parsePlaceholderUsage(original);
  const actual = parsePlaceholderUsage(translated);

  for (const id of actual.keys()) {
    if (!expected.has(id)) {
      return false;
    }
  }

  const sourceText = restorePlaceholders(original, placeholders);
  const translatedText = restorePlaceholders(translated, placeholders);
  const tokensById = new Map(
    [...placeholders.keys()].map((token) => [placeholderId(token), token])
  );

  for (const [id, usage] of expected) {
    const produced = actual.get(id);

    if (produced) {
      if (produced.count !== usage.count) {
        return false;
      }

      const sourceContent = usage.contents[0];

      if (sourceContent === undefined) {
        continue;
      }

      const normalizedSource = normalizePlaceholderContent(sourceContent);

      for (const content of produced.contents) {
        if (normalizePlaceholderContent(content) !== normalizedSource) {
          return false;
        }
      }

      continue;
    }

    const token = tokensById.get(id);

    if (!token || !isInlineablePlaceholder(token)) {
      return false;
    }

    const value = placeholders.get(token) ?? "";

    if (
      countOccurrences(translatedText, value) <
      countOccurrences(sourceText, value)
    ) {
      return false;
    }
  }

  return true;
};

/**
 * Same tokens, same counts, and every visible-text echo intact.
 *
 * The echo is checked rather than demanded: a model that copies `⟦M0⟧` instead
 * of `⟦M0|@alice⟧` still preserved the mention, so it is not worth a repair.
 * A model that sends `⟦M0|bob⟧` for `@alice` changed who the post is about, and
 * that is.
 */
const hasIdenticalPlaceholders = (
  original: string,
  translated: string
): boolean => {
  const expected = parsePlaceholderUsage(original);
  const actual = parsePlaceholderUsage(translated);

  if (expected.size !== actual.size) {
    return false;
  }

  for (const [id, usage] of expected) {
    const produced = actual.get(id);

    if (!produced || produced.count !== usage.count) {
      return false;
    }

    const sourceContent = usage.contents[0];

    if (sourceContent === undefined) {
      continue;
    }

    const normalizedSource = normalizePlaceholderContent(sourceContent);

    for (const content of produced.contents) {
      if (normalizePlaceholderContent(content) !== normalizedSource) {
        return false;
      }
    }
  }

  return true;
};

const PROSE_MIN_LETTERS = 12;
const PROSE_MIN_WORDS = 3;

/**
 * Scripts that write without spaces between words: Tamil, Kana and Han.
 *
 * `toProseSample` only leaves whitespace where the source had punctuation, so a
 * sentence in one of these scripts collapses into a single token as soon as it
 * is not punctuated. The word-count rule then reads a whole paragraph as a
 * leaderboard row, and that verdict is what let a provider echo be cached as
 * `is_noop` — a post that can never translate again. Twelve letters is the
 * prose floor for a spaced word too, so a run that long is prose on its own.
 */
const SPACE_LESS_SCRIPT_PROSE_REGEX = new RegExp(
  `[\\u0b80-\\u0bff\\u3040-\\u30ff\\u4e00-\\u9fff]{${PROSE_MIN_LETTERS},}`,
  "u"
);

/** The prose test every caller needs, on the sample `toProseSample` produced. */
const isProseSample = (sample: string): boolean => {
  if (!sample) {
    return false;
  }

  if ((sample.match(/\p{L}/gu)?.length ?? 0) < PROSE_MIN_LETTERS) {
    return false;
  }

  if (SPACE_LESS_SCRIPT_PROSE_REGEX.test(sample)) {
    return true;
  }

  const words = sample.split(/\s+/).filter((word) => /\p{L}/u.test(word));

  return words.length >= PROSE_MIN_WORDS;
};

const TO_PROSE_BRAND_REGEX = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${BRAND_TERMS.map(escapeRegExp).join("|")})(?![\\p{L}\\p{N}])`,
  "gu"
);

/**
 * Strips protected tokens, links, handles, brands, amounts and custom emoji so
 * only the prose that a translation would have to change is measured.
 */
const toProseSample = (value: string): string =>
  value
    .replace(/⟦[A-Z]?\d+⟧/g, " ")
    .replace(/https?:\/\/\S+/gi, " ")
    // A line that holds nothing but a link has no prose to translate, and it
    // arrives unchanged by contract — so it must never read as a paragraph the
    // translation missed. Without this, a news post's "site.com/story" line kept
    // the whole post out of the cache as "partly untranslated".
    .replace(/(?<![\p{L}\p{N}])(?:[\w-]+\.)+[a-z]{2,}(?:\/\S*)?/giu, (match) =>
      isLikelyBareDomain(match) ? " " : match
    )
    // `@lens/example` is one handle. Stopping at the first word boundary left
    // "example" behind, so a leaderboard of ten names measured as ten words of
    // source-language prose and the post was refused as "partly untranslated" —
    // even though shipping the ranks unchanged is exactly the contract.
    .replace(/[@#$](?:\w+\/)?[\dA-Za-z][\w.]*/gu, " ")
    .replace(/:([a-z0-9_]+):/gi, " ")
    .replace(TO_PROSE_BRAND_REGEX, " ")
    .replace(
      /(?<![\p{L}\p{N}])(?:GHO|USDC|USDT|WETH|ETH|HP)(?![\p{L}\p{N}])/gu,
      " "
    )
    .replace(/\d[\d.,]*/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/**
 * True when the source carries prose a translation would have to change.
 *
 * A leaderboard line ("Top 3:\n1. @alice: 50 GHO") has almost none: every token
 * is a handle, a brand or a number, so a provider echo is the correct answer and
 * must not surface as "Translation failed".
 */
export const isProseLikeContent = (content: string): boolean =>
  isProseSample(toProseSample(content));

/**
 * A bullet marker at the start of a line: `•`, `-`, or `1.`.
 *
 * Only lines that open with one of these are read as list items, so a paragraph
 * of ordinary prose can never be mistaken for a list of names.
 */
const LABEL_LIST_LINE_REGEX = /^\s*(?:[•▪◦‣⁃·*+-]|\d{1,2}[.)])\s+\S/u;

/**
 * Connectors that lower-case inside a name: "Bank of America", "Procter &
 * Gamble", "Johnson and Johnson".
 */
const LABEL_LIST_CONNECTORS = new Set([
  "&",
  "and",
  "da",
  "das",
  "de",
  "del",
  "der",
  "di",
  "dos",
  "du",
  "e",
  "for",
  "la",
  "le",
  "of",
  "the",
  "van",
  "von",
  "y"
]);

const LABEL_LIST_MAX_WORDS = 6;
const CAPITALIZED_WORD_REGEX = /^\p{Lu}/u;

/**
 * True when a paragraph is a bullet list of names rather than prose.
 *
 * "• Salesforce $CRM" is a label, and the correct translation of a brand name is
 * the brand name. A provider that copies such a list wrote the right answer, so
 * flagging the copy as an echo failed the segment, spent a repair call on the
 * same copy and then refused the whole post as "partly untranslated" — the
 * reader lost the paragraphs that had translated fine. Only lines that open with
 * a bullet and stay short while every word is capitalised (or a connector) count
 * as labels, so "• Shares rose 12% on Tuesday" is still prose.
 */
export const isLabelList = (value: string): boolean => {
  const lines = value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return false;
  }

  return lines.every((line) => {
    if (!LABEL_LIST_LINE_REGEX.test(line)) {
      return false;
    }

    const words = toProseSample(line)
      .split(" ")
      .filter((word) => /\p{L}/u.test(word));

    if (!words.length || words.length > LABEL_LIST_MAX_WORDS) {
      return false;
    }

    return words.every(
      (word) =>
        CAPITALIZED_WORD_REGEX.test(word) ||
        LABEL_LIST_CONNECTORS.has(word.toLowerCase())
    );
  });
};

/** Any placeholder token, whatever it carries after the bar. */
const PLACEHOLDER_ID_REGEX = /⟦([A-Za-z])(\d+)(?:\|[^⟧]*)?⟧/g;

/**
 * Reduces a segment to the text a reader would compare by eye.
 *
 * The visible-text suffix (`⟦M0|@hey⟧`) is optional for the provider: it may
 * copy the token with the bar, shorten it to `⟦M0⟧` or drop it and paste the
 * mention back. All three spell the same placeholder, so an echo has to compare
 * ids only. Without this a copied segment that shortened its tokens passed the
 * echo check, was accepted as a translation and shipped as a paragraph still in
 * the source language — the "translated from English" post whose first line was
 * never translated.
 */
const toEchoComparableText = (value: string): string =>
  value
    .replace(PLACEHOLDER_ID_REGEX, "⟦$1$2⟧")
    .replace(/[ \t]+/g, " ")
    .trim();

/**
 * Long prose has to change when it is translated, so a segment that comes back
 * identical was copied rather than translated — the model punting on a
 * proper-noun-heavy headline, or judging it to be already in the target
 * language. Flagging it buys one repair attempt instead of shipping the source
 * text under a "translated" label.
 *
 * The comparison runs on the restored text when the segment's placeholders are
 * known: a copy that shortened a token (`⟦M0⟧` for `⟦M0|@hey⟧`) or pasted the
 * handle back (`@hey`) is the same English sentence, and comparing the raw
 * token spelling let it through as a translation.
 */
const isEchoedProseSegment = (
  original: string,
  candidate: string | undefined,
  placeholders?: Map<string, string>,
  targetLocale?: string
): boolean => {
  if (typeof candidate !== "string") {
    return false;
  }

  const sourceText = placeholders
    ? restorePlaceholders(original, placeholders)
    : original;
  const candidateText = placeholders
    ? restorePlaceholders(candidate, placeholders)
    : candidate;

  if (
    toEchoComparableText(candidateText) !== toEchoComparableText(sourceText)
  ) {
    return false;
  }

  const sample = toProseSample(original);

  if (isLabelList(original)) {
    return false;
  }

  // A block already in the reader's language is right to come back as is: a
  // bilingual post ("Ici je partagerai…" then "Here, I'll be sharing…") was
  // rejected for "echoing" its English half into English.
  if (targetLocale && looksLikeTargetLocale(sourceText, targetLocale)) {
    return false;
  }

  return isProseSample(sample);
};

/**
 * True when a stored translation still carries a paragraph of the source prose
 * in the source language.
 *
 * A segment that fails its checks falls back to its source text, so one bad
 * paragraph used to leave the post reading half Turkish and half English under
 * a "translated" label — and because the mixed result differs from the source,
 * `isTranslationEqualToSource` never noticed and the row stayed cached. A
 * paragraph that matches the source verbatim, is long enough to be prose, and
 * carries no signal of the reader's language is untranslated text, not a
 * translation.
 */
/**
 * Everyday English words the gate's strict list leaves out on purpose (it also
 * decides when to skip a translation, where a false "English" hides a post).
 * Here they only answer "is this unchanged paragraph English?" for an English
 * reader: the English half of a bilingual post ("💬 Here, I'll be sharing:
 * ✔️ Useful infographics") has none of the strict words, so the whole post was
 * refused as "partly untranslated".
 */
const PLAIN_ENGLISH_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "be",
  "but",
  "for",
  "from",
  "have",
  "here",
  "how",
  "i",
  "i'll",
  "i'm",
  "i've",
  "in",
  "is",
  "it",
  "it's",
  "my",
  "of",
  "on",
  "or",
  "our",
  "so",
  "that",
  "the",
  "this",
  "to",
  "we",
  "what",
  "will",
  "with",
  "you",
  "your"
]);

const isPlainEnglishParagraph = (paragraph: string): boolean => {
  const letters = paragraph.match(/\p{L}/gu) ?? [];

  if (!letters.length || letters.some((letter) => !/[A-Za-z]/.test(letter))) {
    return false;
  }

  const locale = detectConfidentSourceLocale(paragraph);

  if (locale && locale !== "en") {
    return false;
  }

  const hits = new Set(
    (
      paragraph
        .toLowerCase()
        .replace(/’/g, "'")
        .match(/[a-z']+/g) ?? []
    ).filter((word) => PLAIN_ENGLISH_WORDS.has(word))
  );

  return hits.size >= 2;
};

export const hasUntranslatedProse = (
  translated: string,
  source: string,
  targetLocale: string
): boolean => {
  if (!translated) {
    return false;
  }

  // Compared without whitespace: a segment that fell back to its source can
  // come back with a space the restored token brought ("昨日の $ZK"), and an
  // exact comparison let that half-Japanese post through to a Turkish reader.
  const spacing = (value: string) => value.replace(/\s+/g, "");
  const sourceParagraphs = new Set(
    source
      .split(/\n{2,}/)
      .map((paragraph) => spacing(normalizeComparableText(paragraph)))
      .filter(Boolean)
  );

  return translated.split(/\n{2,}/).some((paragraph) => {
    const comparable = normalizeComparableText(paragraph);

    if (!comparable || !sourceParagraphs.has(spacing(comparable))) {
      return false;
    }

    // A fenced code block is never translated, so shipping it as written is
    // the contract, not a missing paragraph.
    if (comparable.startsWith("```")) {
      return false;
    }

    if (!hasTranslatableText(comparable)) {
      return false;
    }

    // A bilingual post legitimately repeats the paragraph already written in
    // the reader's language; only source-language prose is a failure.
    if (
      looksLikeTargetLocale(comparable, targetLocale) ||
      (targetLocale === "en" && isPlainEnglishParagraph(comparable))
    ) {
      return false;
    }

    // A bullet list of brand names ships as written: "• Salesforce $CRM" reads
    // the same in every language, and refusing the post over it hid the
    // paragraphs that had translated. Checked on the raw paragraph because the
    // comparable text collapses the line breaks that make it a list.
    if (isLabelList(paragraph)) {
      return false;
    }

    return isProseSample(toProseSample(comparable));
  });
};

/**
 * Returns the indexes whose translation cannot be trusted: missing, empty,
 * re-wrapped onto different lines, copied verbatim, with mangled protected
 * placeholders, or failing one of the meaning checks in
 * `translationValidation.ts`.
 *
 * The locale-aware checks are skipped when no target locale is supplied, which
 * keeps the structural contract (placeholders, newlines, echoes) usable on its
 * own. `placeholderMaps` (aligned with `originals`) lets the placeholder and
 * echo checks read the restored text, so a provider that spelled a mention or a
 * brand out instead of keeping its token is judged on what it actually wrote.
 */
export const findInvalidSegmentIndexes = (
  originals: string[],
  translated: readonly (string | undefined)[],
  targetLocale?: string,
  placeholderMaps?: ReadonlyArray<Map<string, string> | undefined>
): number[] => {
  const invalid: number[] = [];

  for (let index = 0; index < originals.length; index += 1) {
    const candidate = translated[index];
    const placeholders = placeholderMaps?.[index];

    if (typeof candidate !== "string" || !candidate.trim()) {
      invalid.push(index);
      continue;
    }

    const candidateNewlines = countInternalNewlines(candidate);

    if (
      candidateNewlines > countInternalNewlines(originals[index]) ||
      candidateNewlines < countRequiredInternalNewlines(originals[index])
    ) {
      invalid.push(index);
      continue;
    }

    if (
      !hasIdenticalPlaceholders(originals[index], candidate) &&
      !(
        placeholders &&
        preservesInlinedPlaceholders(originals[index], candidate, placeholders)
      )
    ) {
      invalid.push(index);
      continue;
    }

    if (
      isEchoedProseSegment(
        originals[index],
        candidate,
        placeholders,
        targetLocale
      )
    ) {
      invalid.push(index);
      continue;
    }

    if (
      targetLocale &&
      findSegmentViolations({
        original: originals[index],
        targetLocale,
        translated: candidate
      }).length > 0
    ) {
      invalid.push(index);
    }
  }

  return invalid;
};

/**
 * The language-pair checks that rejected a segment, for the usage log.
 *
 * Without it the only signal for a false positive is a post that quietly ships
 * its source text; with it, the threshold that is too tight is visible.
 */
export const describeSegmentViolations = (
  original: string,
  translated: string,
  targetLocale: string
): string[] => findSegmentViolations({ original, targetLocale, translated });

const reassembleTranslatedContent = (
  pieces: ContentPiece[],
  translatedSegments: string[]
): string => {
  const parts: string[] = [];

  for (const piece of pieces) {
    if (!isTranslatablePiece(piece)) {
      parts.push(piece.value);
      continue;
    }

    const translated = translatedSegments[piece.translatableIndex] ?? "";
    parts.push(restorePlaceholders(translated, piece.placeholders));
  }

  return parts.join("");
};

export interface TranslateSegmentsResult {
  segments: string[];
  sourceLocale: string | null;
  /** One entry per job when the request carried `jobSegmentCounts`. */
  sourceLocales?: string[];
}

export type TranslateSegments = (
  segments: string[],
  targetLanguage: string,
  targetLocale: string,
  stage: "primary" | "repair",
  note?: string,
  extra?: TranslationJobExtra
) => Promise<string[] | TranslateSegmentsResult>;

const normalizeSegmentsResult = (
  result: string[] | TranslateSegmentsResult
): TranslateSegmentsResult =>
  Array.isArray(result)
    ? { segments: result, sourceLocale: null }
    : {
        segments: result.segments,
        sourceLocale: result.sourceLocale,
        ...(result.sourceLocales ? { sourceLocales: result.sourceLocales } : {})
      };

/** Brand spellings actually present in the text, sent as a glossary reminder. */
export const collectDoNotTranslateTerms = (content: string): string[] =>
  BRAND_TERMS.filter((term) =>
    new RegExp(
      `(?<![\\p{L}\\p{N}])${escapeRegExp(term)}(?![\\p{L}\\p{N}])`,
      "u"
    ).test(content)
  );

export interface TranslateRequestOptions {
  /**
   * First ~200 characters of the post this one replies to or quotes. It is read
   * for sense only and never translated, so it stays out of the output.
   */
  context?: string | null;
}

export interface PackedTranslateRequestOptions extends TranslateRequestOptions {
  /** One context per content, aligned with the `contents` array. */
  contexts?: (string | null | undefined)[];
  /**
   * Invoked as soon as an individual post in the pack finishes settling so
   * clean translations can stream immediately without waiting behind sibling
   * repair calls.
   */
  onItemSettled?: (index: number, result: StructuredTranslationResult) => void;
}

/**
 * A Traditional Chinese post served to a `zh` reader is the wrong variant, and
 * the character map converts it exactly for free. Converting before the gate is
 * what makes the post translatable at all: the gate saw Han script, called it
 * the reader's language and served it as written.
 */
export interface PreparedSourceContent {
  content: string;
  wasConverted: boolean;
}

export const prepareSourceContent = (
  content: string,
  targetLocale: string
): PreparedSourceContent => {
  if (targetLocale !== "zh" || !isTraditionalChinese(content)) {
    return { content, wasConverted: false };
  }

  const simplified = toSimplifiedChinese(content);

  return { content: simplified, wasConverted: simplified !== content };
};

const buildJobExtra = (
  content: string,
  targetLocale: string,
  context: string | null | undefined,
  doNotTranslate: string[]
): TranslationJobExtra => {
  const glossary = collectGlossary(content, targetLocale);
  const truncatedContext = truncateTranslationContext(context);
  const typos = collectSourceTypos(content);

  return {
    ...(doNotTranslate.length ? { doNotTranslate } : {}),
    ...(glossary.length ? { glossary } : {}),
    register: detectTranslationRegister(content),
    ...(typos.length ? { typos } : {}),
    ...(truncatedContext ? { context: truncatedContext } : {})
  };
};

/** Paragraphs at least this long may be retried a few sentences at a time. */
const SENTENCE_SPLIT_MIN_CHARS = 300;
const SENTENCE_SPLIT_CHUNK_CHARS = 260;
const SENTENCE_SPLIT_MAX_PIECES = 4;

/**
 * Splits one paragraph after sentence-ending punctuation (Latin and CJK) into
 * pieces of roughly `SENTENCE_SPLIT_CHUNK_CHARS`. A protected token is never
 * cut, because the split only happens right after a sentence mark.
 */
export const splitIntoSentenceChunks = (paragraph: string): string[] => {
  const sentences = paragraph
    .split(/(?<=[。！？!?]|\.(?=\s))\s*/u)
    .filter((sentence) => sentence.trim());
  const target = Math.max(
    SENTENCE_SPLIT_CHUNK_CHARS,
    Math.ceil(paragraph.length / SENTENCE_SPLIT_MAX_PIECES)
  );
  const pieces: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    if (
      current &&
      pieces.length < SENTENCE_SPLIT_MAX_PIECES - 1 &&
      current.length + sentence.length > target
    ) {
      pieces.push(current);
      current = "";
    }

    current += (current && !/[。！？]$/u.test(current) ? " " : "") + sentence;
  }

  if (current) {
    pieces.push(current);
  }

  return pieces;
};

const settleTranslatedPlan = async (
  plan: TranslationPlan,
  resolved: string[],
  targetLanguage: string,
  targetLocale: string,
  translateSegments: TranslateSegments,
  sourceLocale: string | null = null,
  extra: TranslationJobExtra = {}
): Promise<StructuredTranslationResult> => {
  // Aligned with `segmentsToTranslate`: the placeholder map each segment was
  // tokenised with, so the checks can compare the text a reader would see.
  const placeholderMaps: Array<Map<string, string> | undefined> = [];

  for (const piece of plan.pieces) {
    if (isTranslatablePiece(piece)) {
      placeholderMaps[piece.translatableIndex] = piece.placeholders;
    }
  }

  let invalidIndexes = findInvalidSegmentIndexes(
    plan.segmentsToTranslate,
    resolved,
    targetLocale,
    placeholderMaps
  );

  // Repair only the broken segments. Re-translating the whole post here used to
  // multiply the token cost by the segment count for a single bad line.
  let repairSourceLocale: string | null = null;

  /**
   * A long paragraph asked for a few sentences at a time; the joined result if
   * it passes every check, otherwise null. See the last-resort step below.
   */
  const translateBySentences = async (
    index: number
  ): Promise<string | null> => {
    const original = plan.segmentsToTranslate[index];
    const pieces = splitIntoSentenceChunks(original);

    if (original.length < SENTENCE_SPLIT_MIN_CHARS || pieces.length < 2) {
      return null;
    }

    try {
      const translatedPieces = await Promise.all(
        pieces.map(async (piece, pieceIndex) => {
          const pieceExtra = withChunkSurroundingText(
            extra ?? {},
            original,
            pieceIndex
          );
          const result = normalizeSegmentsResult(
            await translateSegments(
              [piece],
              targetLanguage,
              targetLocale,
              "repair",
              "retranslate",
              pieceExtra
            )
          );

          const candidate = result.segments[0] ?? piece;

          if (
            findInvalidSegmentIndexes([piece], [candidate], targetLocale)
              .length === 0
          ) {
            return candidate;
          }

          const retried = normalizeSegmentsResult(
            await translateSegments(
              [piece],
              targetLanguage,
              targetLocale,
              "repair",
              "retranslate",
              pieceExtra
            )
          );

          return retried.segments[0] ?? candidate;
        })
      );
      const joiner = targetLocale === "zh" || targetLocale === "ja" ? "" : " ";
      const candidate = translatedPieces
        .map((piece) => piece.trim())
        .join(joiner);

      return findInvalidSegmentIndexes([original], [candidate], targetLocale, [
        placeholderMaps[index]
      ]).length === 0
        ? candidate
        : null;
    } catch {
      return null;
    }
  };

  // A long paragraph that came back verbatim rarely translates on a plain
  // retry (it took three rounds and 13s for a Chinese post), so its sentence
  // split starts now, next to the repair call, instead of after it.
  const earlySplits = new Map<number, Promise<string | null>>();

  for (const index of invalidIndexes) {
    if (
      plan.segmentsToTranslate[index].length >= SENTENCE_SPLIT_MIN_CHARS &&
      isEchoedProseSegment(
        plan.segmentsToTranslate[index],
        resolved[index],
        placeholderMaps[index]
      )
    ) {
      earlySplits.set(index, translateBySentences(index));
    }
  }

  if (invalidIndexes.length) {
    try {
      // A copied segment is the one failure a plain retry is likely to repeat,
      // so say so explicitly and let the model know a second copy is a failure.
      const needsEchoRepair = invalidIndexes.some((index) =>
        isEchoedProseSegment(
          plan.segmentsToTranslate[index],
          resolved[index],
          placeholderMaps[index],
          targetLocale
        )
      );

      const repairExtra: TranslationJobExtra | undefined =
        plan.segmentsToTranslate.length > 1 && !extra?.surroundingText
          ? {
              ...extra,
              surroundingText: clipSurroundingText(
                plan.segmentsToTranslate.join("\n\n")
              )
            }
          : extra;

      const repaired = await translateSegments(
        invalidIndexes.map((index) => plan.segmentsToTranslate[index]),
        targetLanguage,
        targetLocale,
        "repair",
        needsEchoRepair ? "retranslate" : undefined,
        repairExtra
      );

      const repairedResult = normalizeSegmentsResult(repaired);
      const repairedSegments = repairedResult.segments;
      repairSourceLocale = normalizeSourceLocale(repairedResult.sourceLocale);

      invalidIndexes.forEach((segmentIndex, repairIndex) => {
        const candidate = repairedSegments[repairIndex];

        if (typeof candidate === "string" && candidate.trim()) {
          resolved[segmentIndex] = candidate;
        }
      });
    } catch {
      // Keep the primary result; the fallback below still protects the output.
    }

    invalidIndexes = findInvalidSegmentIndexes(
      plan.segmentsToTranslate,
      resolved,
      targetLocale,
      placeholderMaps
    );

    // The repair call carried only the rejected segments. When the model says
    // their language is already the reader's and hands them back unchanged,
    // the echo is the right answer, not a failure: the English half of a
    // bilingual post ("💬 Here, I'll be sharing: ✔️ Useful infographics") is
    // too short for the word lists to call it English, so it kept shipping the
    // whole post as "partly untranslated". A block the gate can name as
    // another language is never accepted this way. Only a mixed post qualifies:
    // when every segment is an echo the post is already in the reader's
    // language, and the caller reports that as "no translation needed".
    const translatedSegmentCount =
      plan.segmentsToTranslate.length - invalidIndexes.length;

    if (
      translatedSegmentCount > 0 &&
      repairSourceLocale === normalizeSourceLocale(targetLocale)
    ) {
      invalidIndexes = invalidIndexes.filter((index) => {
        const original = plan.segmentsToTranslate[index];
        const candidate = resolved[index];
        const namedLocale = detectConfidentSourceLocale(
          restorePlaceholders(original, placeholderMaps[index] ?? new Map())
        );

        return !(
          isEchoedProseSegment(original, candidate, placeholderMaps[index]) &&
          (namedLocale === null || namedLocale === targetLocale) &&
          findSegmentViolations({
            original,
            targetLocale,
            translated: candidate ?? ""
          }).length === 0
        );
      });
    }
  }

  // A segment the model keeps in the source language (an exact or partial
  // echo, twice) goes through English first. A Spanish post with slang came
  // back Spanish for a Malay reader on every attempt and every temperature,
  // while its English rendering translated into Malay cleanly. Two calls, only
  // on this failure path; the result must pass the same checks.
  if (targetLocale !== "en") {
    const stubborn = invalidIndexes.filter((index) => {
      const original = plan.segmentsToTranslate[index];
      const candidate = resolved[index] ?? "";

      return (
        isEchoedProseSegment(original, candidate, placeholderMaps[index]) ||
        findSegmentViolations({
          original,
          targetLocale,
          translated: candidate
        }).includes("source-residue")
      );
    });

    if (stubborn.length) {
      try {
        const english = normalizeSegmentsResult(
          await translateSegments(
            stubborn.map((index) => plan.segmentsToTranslate[index]),
            "English",
            "en",
            "repair",
            "retranslate",
            extra
          )
        ).segments;
        const pivoted = normalizeSegmentsResult(
          await translateSegments(
            stubborn.map(
              (index, position) =>
                english[position] ?? plan.segmentsToTranslate[index]
            ),
            targetLanguage,
            targetLocale,
            "repair",
            undefined,
            extra
          )
        ).segments;

        stubborn.forEach((index, position) => {
          const candidate = pivoted[position];
          const intermediate = english[position];

          if (
            typeof candidate === "string" &&
            // The second hop can leave English behind ("come shake your ass"
            // in a Malay post), which the check against the Spanish source
            // cannot see.
            !(
              typeof intermediate === "string" &&
              findSegmentViolations({
                original: intermediate,
                targetLocale,
                translated: candidate
              }).includes("source-residue")
            ) &&
            findInvalidSegmentIndexes(
              [plan.segmentsToTranslate[index]],
              [candidate],
              targetLocale,
              [placeholderMaps[index]]
            ).length === 0
          ) {
            resolved[index] = candidate;
            invalidIndexes = invalidIndexes.filter((value) => value !== index);
          }
        });
      } catch {
        // The fallbacks below still apply.
      }
    }
  }

  // Last resort for a long paragraph the model returned unchanged twice: ask
  // for it a few sentences at a time. A 977-character Chinese post came back
  // verbatim for a German reader on every attempt while each half of it
  // translated fine. The pieces are joined and must pass the same checks as
  // any other segment; otherwise the source text still ships.
  for (const index of [...invalidIndexes]) {
    if (
      !isEchoedProseSegment(
        plan.segmentsToTranslate[index],
        resolved[index],
        placeholderMaps[index]
      )
    ) {
      continue;
    }

    const candidate = await (earlySplits.get(index) ??
      translateBySentences(index));

    if (candidate) {
      resolved[index] = candidate;
      invalidIndexes = invalidIndexes.filter((value) => value !== index);
    }
  }

  // Anything still broken ships as its source text: a readable original beats a
  // translation with destroyed mentions, links or emoji.
  if (invalidIndexes.length) {
    // A post that silently falls back to its source text is the only symptom of
    // a threshold that is too tight, so name the checks that fired.
    console.warn(
      `[translate-rejected] ${JSON.stringify({
        checks: invalidIndexes.flatMap((index) =>
          describeSegmentViolations(
            plan.segmentsToTranslate[index],
            resolved[index] ?? "",
            targetLocale
          )
        ),
        rejected: invalidIndexes.length,
        targetLocale
      })}`
    );

    for (const index of invalidIndexes) {
      resolved[index] = plan.segmentsToTranslate[index];
    }
  }

  return {
    degraded: invalidIndexes.length > 0,
    sourceLocale,
    translatedContent: reassembleTranslatedContent(plan.pieces, resolved)
  };
};

/**
 * A long post is translated as a few concurrent calls instead of one.
 *
 * The model writes its answer one token at a time, so a single call's wall time
 * grows with the output: a 1,283-character post into Tamil took 8.9s, while the
 * median post took 1.8s. Splitting the segment list into contiguous chunks and
 * sending them at once brings a long post close to the time of its longest
 * chunk. The system prompt is a cached prefix, so the extra calls cost little.
 * Segments are never split, so a single long paragraph stays one call.
 */
export const PARALLEL_PRIMARY_MIN_CHARS = 700;

/**
 * Every parallel chunk carries the surrounding text, so it is paid once per
 * chunk as uncached input. Names, slogans and tone are set early in a post;
 * the first few thousand characters are enough to stay consistent, and a
 * 25,000-character post no longer sends four copies of itself.
 */
export const MAX_SURROUNDING_CHARS = 3000;

export const clipSurroundingText = (value: string): string =>
  value.length <= MAX_SURROUNDING_CHARS
    ? value
    : `${value.slice(0, MAX_SURROUNDING_CHARS).replace(/\s+\S*$/u, "")}…`;

/**
 * Surrounding text for one of the concurrent pieces of a long post.
 *
 * Every piece used to carry up to 3,000 characters of the post as uncached
 * input, so a 2,000-character post split four ways was billed for ~10,000
 * characters instead of 2,000 — most of the daily cache-miss spend. Names,
 * slogans and the form of address are set in the opening, so later pieces get
 * only that opening, and the first piece, which is the opening, gets none.
 * The pieces still run at once, so the post is not slower: it is a little
 * faster, with less input to read per call.
 */
export const MAX_CHUNK_SURROUNDING_CHARS = 800;

export const clipChunkSurroundingText = (
  value: string,
  chunkIndex: number
): string | undefined => {
  if (chunkIndex === 0) {
    return undefined;
  }

  return value.length <= MAX_CHUNK_SURROUNDING_CHARS
    ? value
    : `${value.slice(0, MAX_CHUNK_SURROUNDING_CHARS).replace(/\s+\S*$/u, "")}…`;
};

const withChunkSurroundingText = (
  extra: TranslationJobExtra,
  value: string,
  chunkIndex: number
): TranslationJobExtra => {
  const surroundingText = clipChunkSurroundingText(value, chunkIndex);
  const { surroundingText: _omitted, ...rest } = extra;

  return surroundingText ? { ...rest, surroundingText } : rest;
};
export const PARALLEL_PRIMARY_CHUNK_CHARS = 450;
export const PARALLEL_PRIMARY_MAX_CHUNKS = 4;

/** Contiguous index ranges of roughly `chunkChars` each, at most `maxChunks`. */
export const chunkSegmentsForParallel = (
  segments: readonly string[],
  chunkChars = PARALLEL_PRIMARY_CHUNK_CHARS,
  maxChunks = PARALLEL_PRIMARY_MAX_CHUNKS
): number[][] => {
  const totalChars = segments.reduce((sum, segment) => sum + segment.length, 0);
  const target = Math.max(chunkChars, Math.ceil(totalChars / maxChunks));
  const chunks: number[][] = [];
  let current: number[] = [];
  let currentChars = 0;

  segments.forEach((segment, index) => {
    // The last chunk takes whatever is left, so the count never exceeds the cap.
    if (
      current.length &&
      chunks.length < maxChunks - 1 &&
      currentChars + segment.length > target
    ) {
      chunks.push(current);
      current = [];
      currentChars = 0;
    }

    current.push(index);
    currentChars += segment.length;
  });

  if (current.length) {
    chunks.push(current);
  }

  return chunks;
};

const mostCommonLocale = (locales: Array<string | null>): string | null => {
  const counts = new Map<string, number>();

  for (const locale of locales) {
    if (locale) {
      counts.set(locale, (counts.get(locale) ?? 0) + 1);
    }
  }

  let best: string | null = null;

  for (const [locale, count] of counts) {
    if (!best || count > (counts.get(best) ?? 0)) {
      best = locale;
    }
  }

  return best;
};

const translatePrimarySegments = async (
  segments: string[],
  targetLanguage: string,
  targetLocale: string,
  translateSegments: TranslateSegments,
  extra: TranslationJobExtra
): Promise<TranslateSegmentsResult> => {
  const totalChars = segments.reduce((sum, segment) => sum + segment.length, 0);

  // One long paragraph has no segment boundary to split on, so it is split at
  // sentence marks instead. A 962-character Chinese paragraph took 6s for the
  // first call alone; its sentence groups come back in about the time of one.
  if (segments.length === 1 && totalChars >= PARALLEL_PRIMARY_MIN_CHARS) {
    const pieces = splitIntoSentenceChunks(segments[0]);

    if (pieces.length > 1) {
      const pieceExtraFor = (index: number): TranslationJobExtra =>
        withChunkSurroundingText(extra, segments[0], index);
      const translatePiece = (piece: string, index: number) =>
        translateSegments(
          [piece],
          targetLanguage,
          targetLocale,
          "primary",
          undefined,
          pieceExtraFor(index)
        );
      const isGoodPiece = (
        index: number,
        outcome: PromiseSettledResult<string[] | TranslateSegmentsResult>
      ): boolean => {
        if (outcome.status !== "fulfilled") {
          return false;
        }

        const candidate = normalizeSegmentsResult(outcome.value).segments[0];

        return (
          typeof candidate === "string" &&
          findInvalidSegmentIndexes([pieces[index]], [candidate], targetLocale)
            .length === 0
        );
      };

      // Each piece is checked against its own source the moment it returns
      // (one piece that came back in Chinese hid inside an otherwise English
      // paragraph), and a failed or broken piece is retried on its own right
      // away instead of after the slowest sibling: the retry used to start at
      // 2.5s and stretch a 2.7s post to 5.6s. A piece is never re-sent as the
      // whole paragraph, which re-ran the slow single call (24s in one run).
      const settled = await Promise.all(
        pieces.map(async (piece, index) => {
          const pieceExtra = pieceExtraFor(index);
          const [first] = await Promise.allSettled([
            translatePiece(piece, index)
          ]);

          if (isGoodPiece(index, first)) {
            return first;
          }

          const [retried] = await Promise.allSettled([
            translateSegments(
              [piece],
              targetLanguage,
              targetLocale,
              first.status === "fulfilled" ? "repair" : "primary",
              first.status === "fulfilled" ? "retranslate" : undefined,
              pieceExtra
            )
          ]);

          if (isGoodPiece(index, retried) || targetLocale === "en") {
            return retried.status === "fulfilled" ? retried : first;
          }

          // A piece the model keeps in the source language twice goes through
          // English, as a whole segment would, but only this piece: dropping to
          // the whole-paragraph path for it cost 24s in one run.
          const [pivoted] = await Promise.allSettled([
            (async () => {
              const english = normalizeSegmentsResult(
                await translateSegments(
                  [piece],
                  "English",
                  "en",
                  "repair",
                  "retranslate",
                  pieceExtra
                )
              ).segments[0];

              return translateSegments(
                [english ?? piece],
                targetLanguage,
                targetLocale,
                "repair",
                undefined,
                pieceExtra
              );
            })()
          ]);

          if (isGoodPiece(index, pivoted)) {
            return pivoted;
          }

          return retried.status === "fulfilled" ? retried : first;
        })
      );

      const piecesHold = settled.every((outcome, index) =>
        isGoodPiece(index, outcome)
      );

      // A piece still broken after its retry sends the paragraph down the
      // whole-paragraph path, where the repair and fallbacks apply; joining it
      // would ship part of the post untranslated.
      if (piecesHold) {
        const results = settled.map((outcome) =>
          normalizeSegmentsResult(
            (
              outcome as PromiseFulfilledResult<
                string[] | TranslateSegmentsResult
              >
            ).value
          )
        );
        const joiner =
          targetLocale === "zh" || targetLocale === "ja" ? "" : " ";

        return {
          segments: [
            results
              .map((result, index) =>
                (result.segments[0] ?? pieces[index]).trim()
              )
              .join(joiner)
          ],
          sourceLocale: mostCommonLocale(
            results.map((result) => result.sourceLocale)
          )
        };
      }
      // A failed piece: fall through to the whole-paragraph call.
    }
  }

  const chunks =
    segments.length > 1 && totalChars >= PARALLEL_PRIMARY_MIN_CHARS
      ? chunkSegmentsForParallel(segments)
      : [];

  if (chunks.length < 2) {
    return normalizeSegmentsResult(
      await translateSegments(
        segments,
        targetLanguage,
        targetLocale,
        "primary",
        undefined,
        extra
      )
    );
  }

  const fullText = segments.join("\n\n");
  const settled = await Promise.allSettled(
    chunks.map((indexes, chunkIndex) =>
      translateSegments(
        indexes.map((index) => segments[index]),
        targetLanguage,
        targetLocale,
        "primary",
        undefined,
        withChunkSurroundingText(extra, fullText, chunkIndex)
      )
    )
  );

  if (settled.every((outcome) => outcome.status === "rejected")) {
    throw (settled[0] as PromiseRejectedResult).reason;
  }

  // A chunk that failed leaves its segments unset; the settle step sees them
  // as untranslated and sends them through the normal repair call.
  const merged: string[] = new Array(segments.length);
  const locales: Array<string | null> = [];

  settled.forEach((outcome, chunkIndex) => {
    if (outcome.status !== "fulfilled") {
      return;
    }

    const result = normalizeSegmentsResult(outcome.value);
    locales.push(result.sourceLocale);
    chunks[chunkIndex].forEach((segmentIndex, position) => {
      const candidate = result.segments[position];

      if (typeof candidate === "string") {
        merged[segmentIndex] = candidate;
      }
    });
  });

  return { segments: merged, sourceLocale: mostCommonLocale(locales) };
};

export const translatePreservingStructure = async (
  content: string,
  targetLanguage: string,
  targetLocale: string,
  translateSegments: TranslateSegments,
  options: TranslateRequestOptions = {}
): Promise<StructuredTranslationResult> => {
  // Entities are decoded before planning rather than protected as tokens: a
  // token inside a word (`Here⟦T0⟧s`) leaves the provider nowhere to put it,
  // and dropping it failed the whole segment. Decoded text also cannot be
  // split into `& #8217;`, so the hazard the token guarded is gone.
  const decodedContent = decodeHtmlEntityText(
    prepareSourceContent(content, targetLocale).content
  );
  const plan = buildTranslationPlan(decodedContent, targetLocale);
  const doNotTranslate = collectDoNotTranslateTerms(decodedContent);

  if (!plan.segmentsToTranslate.length) {
    return {
      degraded: false,
      sourceLocale: null,
      translatedContent: decodedContent
    };
  }

  const extra = buildJobExtra(
    decodedContent,
    targetLocale,
    options.context,
    doNotTranslate
  );
  const primary = await translatePrimarySegments(
    plan.segmentsToTranslate,
    targetLanguage,
    targetLocale,
    translateSegments,
    extra
  );
  const resolved = plan.segmentsToTranslate.map(
    (segment, index) => primary.segments[index] ?? segment
  );

  return settleTranslatedPlan(
    plan,
    resolved,
    targetLanguage,
    targetLocale,
    translateSegments,
    primary.sourceLocale,
    extra
  );
};

/**
 * Translates several short posts in one primary provider call by concatenating
 * their protected segments. Repairs stay per post so a broken item cannot tax
 * the rest of the pack.
 */
export const translatePackedPreservingStructure = async (
  contents: string[],
  targetLanguage: string,
  targetLocale: string,
  translateSegments: TranslateSegments,
  options: PackedTranslateRequestOptions = {}
): Promise<StructuredTranslationResult[]> => {
  if (contents.length <= 1) {
    if (!contents.length) {
      return [];
    }

    return [
      await translatePreservingStructure(
        contents[0],
        targetLanguage,
        targetLocale,
        translateSegments,
        { context: options.contexts?.[0] ?? options.context }
      )
    ];
  }

  const decodedContents = contents.map((content) =>
    decodeHtmlEntityText(prepareSourceContent(content, targetLocale).content)
  );
  const plans = decodedContents.map((content) =>
    buildTranslationPlan(content, targetLocale)
  );
  const allPrimary: string[] = [];
  const planOffsets: number[] = [];
  const doNotTranslate = [
    ...new Set(decodedContents.flatMap(collectDoNotTranslateTerms))
  ];
  const jobExtras = decodedContents.map((content, index) =>
    buildJobExtra(
      content,
      targetLocale,
      options.contexts?.[index] ?? options.context,
      doNotTranslate
    )
  );

  for (const plan of plans) {
    planOffsets.push(allPrimary.length);
    allPrimary.push(...plan.segmentsToTranslate);
  }

  if (!allPrimary.length) {
    return decodedContents.map((content) => ({
      degraded: false,
      sourceLocale: null,
      translatedContent: content
    }));
  }

  // The union of every job's terms, capped: a pack that mentions a Halloween
  // post and a token sale needs both rows, and neither may be dropped because
  // the other job came first.
  const glossary: GlossaryEntry[] = [];
  const seenTerms = new Set<string>();

  for (const extra of jobExtras) {
    for (const entry of extra.glossary ?? []) {
      if (
        seenTerms.has(entry.term) ||
        glossary.length >= MAX_GLOSSARY_ENTRIES
      ) {
        continue;
      }

      seenTerms.add(entry.term);
      glossary.push(entry);
    }
  }

  const jobs: TranslationJobDescriptor[] = plans.map((plan, index) => ({
    segmentCount: plan.segmentsToTranslate.length,
    ...(jobExtras[index].register
      ? { register: jobExtras[index].register }
      : {}),
    ...(jobExtras[index].context ? { context: jobExtras[index].context } : {}),
    ...(jobExtras[index].typos ? { typos: jobExtras[index].typos } : {})
  }));

  const primary = normalizeSegmentsResult(
    await translateSegments(
      allPrimary,
      targetLanguage,
      targetLocale,
      "primary",
      undefined,
      {
        jobSegmentCounts: jobs.map((job) => job.segmentCount),
        jobs,
        ...(glossary.length ? { glossary } : {}),
        ...(doNotTranslate.length ? { doNotTranslate } : {})
      }
    )
  );
  const translated = primary.segments;

  return Promise.all(
    plans.map(async (plan, index) => {
      // The provider labels every job in a packed call. If it labelled one, the
      // whole array is suspect: leave it null and let the reader's device label
      // the post from its own detection instead of showing a wrong language.
      const jobSourceLocale =
        primary.sourceLocales && primary.sourceLocales.length === plans.length
          ? primary.sourceLocales[index] || null
          : plans.length === 1
            ? primary.sourceLocale
            : null;

      if (!plan.segmentsToTranslate.length) {
        const result: StructuredTranslationResult = {
          degraded: false,
          sourceLocale: jobSourceLocale,
          translatedContent: decodedContents[index]
        };
        options.onItemSettled?.(index, result);
        return result;
      }

      const offset = planOffsets[index];
      const resolved = plan.segmentsToTranslate.map(
        (segment, segmentIndex) => translated[offset + segmentIndex] ?? segment
      );

      const settled = await settleTranslatedPlan(
        plan,
        resolved,
        targetLanguage,
        targetLocale,
        translateSegments,
        jobSourceLocale,
        jobExtras[index]
      );
      options.onItemSettled?.(index, settled);
      return settled;
    })
  );
};
