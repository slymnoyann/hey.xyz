/**
 * Per-language term policy for the glossary.
 *
 * The system prompt is a fixed prefix — it earns DeepSeek's ~50x prefix-cache
 * discount only when it matches byte for byte — so a term table cannot live
 * there. Instead each job carries a `glossary` of just the terms its own text
 * contains, which costs roughly 20 tokens per matched term and keeps the prefix
 * untouched.
 *
 * Three policies, because "translate it" is the wrong answer for a product name
 * and equally wrong for community vocabulary:
 *
 *   keep       the term travels verbatim (community acronyms, ticker symbols)
 *   translate  the language has a settled equivalent (ngl, W, L, airdrop)
 *   adapt      keep the root but fit the language's morphology (Turkish "mintle")
 *
 * `keep` is the only policy the validator can enforce, because it is the only
 * one whose output is predictable without the model.
 */
import { detectConfidentSourceLocale } from "./translationGate.ts";

export type TermPolicy = "keep" | "translate" | "adapt";

interface TermRule {
  /** Canonical English spelling; matching is case-insensitive and whole-word. */
  source: string;
  policy: TermPolicy;
  /** Locale → settled rendering. Absent means the term stays as written. */
  renderings?: Readonly<Record<string, string>>;
  /** Morphology note for `adapt` terms, where a single string cannot be right. */
  note?: string;
  /**
   * The spelling is also an ordinary word in another app language (Spanish
   * "ser" is "to be", Turkish "fren" is "brake"). Such a term counts only when
   * the text is not confidently in another language: the eval set had a
   * Spanish post told to keep "ser", and the correct English translation was
   * rejected for dropping it.
   */
  ambiguous?: true;
  /**
   * Match the exact case, and never next to an apostrophe. Single-letter
   * slang ("W", "L") otherwise matched French "l’entends" and failed every
   * translation of it.
   */
  exact?: true;
}

const TERM_RULES: readonly TermRule[] = [
  // ── Community vocabulary: never expanded, never localised ────────────────
  { policy: "keep", source: "wagmi" },
  { policy: "keep", source: "hodl" },
  { policy: "keep", source: "lfg" },
  { policy: "keep", source: "dyor" },
  { policy: "keep", source: "nfa" },
  { policy: "keep", source: "fud" },
  { policy: "keep", source: "fomo" },
  { ambiguous: true, policy: "keep", source: "ser" },
  { ambiguous: true, policy: "keep", source: "fren" },
  { ambiguous: true, policy: "keep", source: "frens" },
  { policy: "keep", source: "NFT" },
  { policy: "keep", source: "DeFi" },
  { policy: "keep", source: "TVL" },
  { policy: "keep", source: "APY" },
  { policy: "keep", source: "ATH" },

  // ── Slang with a settled equivalent in most languages ────────────────────
  {
    policy: "translate",
    renderings: {
      de: "ehrlich gesagt",
      es: "sinceramente",
      fr: "honnêtement",
      id: "jujur",
      ja: "正直",
      ms: "jujur",
      ru: "честно говоря",
      ta: "உண்மையா",
      tr: "açıkçası",
      uk: "чесно кажучи",
      vi: "thật lòng",
      zh: "说实话"
    },
    source: "ngl"
  },
  {
    ambiguous: true,
    exact: true,
    policy: "translate",
    renderings: {
      de: "Sieg",
      es: "victoria",
      fr: "victoire",
      id: "kemenangan",
      ja: "勝利",
      ms: "kemenangan",
      ru: "победа",
      ta: "வெற்றி",
      tr: "galibiyet",
      uk: "перемога",
      vi: "chiến thắng",
      zh: "胜利"
    },
    source: "W"
  },
  {
    ambiguous: true,
    exact: true,
    policy: "translate",
    renderings: {
      de: "Niederlage",
      es: "derrota",
      fr: "défaite",
      id: "kekalahan",
      ja: "敗北",
      ms: "kekalahan",
      ru: "поражение",
      ta: "தோல்வி",
      tr: "kayıp",
      uk: "поразка",
      vi: "thất bại",
      zh: "失败"
    },
    source: "L"
  },

  {
    ambiguous: true,
    policy: "translate",
    renderings: {
      de: "ehrlich gesagt",
      es: "la verdad",
      fr: "franchement",
      id: "jujur",
      ja: "正直",
      ms: "jujur",
      ru: "честно говоря",
      ta: "உண்மையைச் சொன்னால்",
      tr: "açıkçası",
      uk: "чесно кажучи",
      vi: "thật ra",
      zh: "说实话"
    },
    source: "tbh"
  },
  {
    ambiguous: true,
    policy: "translate",
    renderings: {
      de: "meiner Meinung nach",
      es: "en mi opinión",
      fr: "à mon avis",
      id: "menurutku",
      ja: "個人的には",
      ms: "pada pendapat saya",
      ru: "на мой взгляд",
      ta: "என் கருத்தில்",
      tr: "bence",
      uk: "на мою думку",
      vi: "theo tôi",
      zh: "在我看来"
    },
    source: "imo"
  },
  {
    ambiguous: true,
    policy: "translate",
    renderings: {
      de: "meiner bescheidenen Meinung nach",
      es: "en mi humilde opinión",
      fr: "à mon humble avis",
      id: "menurutku",
      ja: "個人的には",
      ms: "pada pendapat saya",
      ru: "по моему скромному мнению",
      ta: "என் பணிவான கருத்தில்",
      tr: "bence",
      uk: "на мою скромну думку",
      vi: "theo ý kiến cá nhân tôi",
      zh: "在我看来"
    },
    source: "imho"
  },
  {
    ambiguous: true,
    policy: "translate",
    renderings: {
      de: "zur Info",
      es: "para tu información",
      fr: "pour info",
      id: "sekadar info",
      ja: "参考までに",
      ms: "untuk makluman",
      ru: "к сведению",
      ta: "தகவலுக்கு",
      tr: "bilginize",
      uk: "до відома",
      vi: "để bạn biết",
      zh: "供参考"
    },
    source: "fyi"
  },
  {
    ambiguous: true,
    policy: "translate",
    renderings: {
      de: "im echten Leben",
      es: "en la vida real",
      fr: "dans la vraie vie",
      id: "di dunia nyata",
      ja: "リアルで",
      ms: "di dunia sebenar",
      ru: "в реальной жизни",
      ta: "நிஜ வாழ்க்கையில்",
      tr: "gerçek hayatta",
      uk: "у реальному житті",
      vi: "ngoài đời thực",
      zh: "在现实生活中"
    },
    source: "irl"
  },
  {
    policy: "translate",
    renderings: {
      de: "bullisch",
      es: "alcista",
      fr: "haussier",
      ja: "強気",
      ru: "настроен по-бычьи",
      ta: "ஏற்ற எதிர்பார்ப்பு",
      tr: "yükseliş beklentili",
      uk: "налаштований по-бичачому",
      vi: "lạc quan tăng giá",
      zh: "看涨"
    },
    source: "bullish"
  },
  {
    policy: "translate",
    renderings: {
      de: "bärisch",
      es: "bajista",
      fr: "baissier",
      ja: "弱気",
      ru: "настроен по-медвежьи",
      ta: "இறக்க எதிர்பார்ப்பு",
      tr: "düşüş beklentili",
      uk: "налаштований по-ведмежому",
      vi: "bi quan giảm giá",
      zh: "看跌"
    },
    source: "bearish"
  },

  // ── One settled rendering per language, chosen once ──────────────────────
  {
    policy: "translate",
    renderings: {
      ja: "ハロウィン",
      ru: "Хэллоуин",
      ta: "ஹாலோவீன்",
      tr: "Cadılar Bayramı",
      uk: "Геловін",
      zh: "万圣节"
    },
    source: "Halloween"
  },
  {
    policy: "translate",
    renderings: {
      ja: "エアドロップ",
      ru: "эйрдроп",
      ta: "ஏர்ட்ராப்",
      uk: "ейрдроп",
      zh: "空投"
    },
    source: "airdrop"
  },
  {
    policy: "translate",
    renderings: {
      ja: "ステーキング",
      ru: "стейкинг",
      ta: "ஸ்டேக்கிங்",
      uk: "стейкінг",
      zh: "质押"
    },
    source: "staking"
  },
  {
    policy: "translate",
    renderings: {
      ja: "ホワイトリスト",
      ru: "белый список",
      tr: "beyaz liste",
      uk: "білий список",
      zh: "白名单"
    },
    source: "whitelist"
  },

  // ── Verb whose conjugation no single rendering can express ───────────────
  {
    note: "Keep the English root and add the language's own verb endings (Turkish: mintle, mintledim; German: minten).",
    policy: "adapt",
    source: "mint"
  },
  {
    note: "Keep the English root and add the language's own verb endings (Turkish: mintle, mintledim; German: minten).",
    policy: "adapt",
    source: "minting"
  },
  {
    note: "Keep the English root and add the language's own verb endings (Turkish: mintle, mintledim; German: minten).",
    policy: "adapt",
    source: "minted"
  }
];

export interface GlossaryEntry {
  note?: string;
  policy: TermPolicy;
  rendering?: string;
  term: string;
}

/** Keeps the injected glossary small: it is re-sent with every job. */
export const MAX_GLOSSARY_ENTRIES = 8;

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Terms are Latin, so only Latin letters and digits end a word. Japanese and
 * Chinese write no spaces: "ATH更新" is ATH followed by a kanji, and a
 * `\p{L}` boundary read the kept term as missing and rejected the translation.
 */
const termRegex = (rule: Pick<TermRule, "exact" | "source">): RegExp =>
  rule.exact
    ? new RegExp(
        `(?<![\\p{Script=Latin}\\p{N}'’])${escapeRegExp(rule.source)}(?![\\p{Script=Latin}\\p{N}'’])`,
        "u"
      )
    : new RegExp(
        `(?<![\\p{Script=Latin}\\p{N}])${escapeRegExp(rule.source)}(?![\\p{Script=Latin}\\p{N}])`,
        "iu"
      );

const TERM_MATCHERS = TERM_RULES.map((rule) => ({
  regex: termRegex(rule),
  rule
}));

const RULES_BY_TERM = new Map(TERM_RULES.map((rule) => [rule.source, rule]));

/** English slang only means slang in text that is not plainly another language. */
const isForeignProse = (content: string): boolean => {
  const locale = detectConfidentSourceLocale(content);

  return locale !== null && locale !== "en";
};

/**
 * The glossary a job actually needs: only terms present in its own text, so a
 * post about a token sale never pays for the Halloween row.
 */
export const collectGlossary = (
  content: string,
  targetLocale: string
): GlossaryEntry[] => {
  const entries: GlossaryEntry[] = [];
  let foreign: boolean | undefined;

  for (const { regex, rule } of TERM_MATCHERS) {
    if (entries.length >= MAX_GLOSSARY_ENTRIES) {
      break;
    }

    if (!regex.test(content)) {
      continue;
    }

    if (rule.ambiguous) {
      foreign ??= isForeignProse(content);

      if (foreign) {
        continue;
      }
    }

    const rendering = rule.renderings?.[targetLocale];
    // A `translate` term with no settled rendering for this language stays as
    // written; listing it would only invite the model to invent one.
    if (rule.policy === "translate" && !rendering) {
      entries.push({ policy: "keep", term: rule.source });
      continue;
    }

    entries.push({
      policy: rule.policy,
      term: rule.source,
      ...(rendering ? { rendering } : {}),
      ...(rule.note ? { note: rule.note } : {})
    });
  }

  return entries;
};

/**
 * `keep` terms that disappeared from the output.
 *
 * This is the check that catches "Hey User Rewards" reading as "Merhaba
 * Kullanıcı Ödülleri". Matching is case-insensitive because casing drifts
 * harmlessly at the start of a sentence, while presence never does.
 */
export const findMissingKeptTerms = (
  source: string,
  translated: string,
  targetLocale: string
): string[] => {
  const missing: string[] = [];

  for (const entry of collectGlossary(source, targetLocale)) {
    if (entry.policy !== "keep") {
      continue;
    }

    if (
      termRegex({
        exact: RULES_BY_TERM.get(entry.term)?.exact,
        source: entry.term
      }).test(translated)
    ) {
      continue;
    }

    missing.push(entry.term);
  }

  return missing;
};
