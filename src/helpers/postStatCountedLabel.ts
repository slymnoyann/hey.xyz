import type { Locale } from "@/i18n/types";

export type PostStatCountedKind =
  | "bookmark"
  | "collect"
  | "comment"
  | "like"
  | "quote"
  | "repost"
  | "tip"
  | "view";

interface CountedNounForms {
  few?: string;
  one: string;
  other: string;
}

/**
 * How the noun after a count inflects.
 *
 * - invariant: the numeral already marks number (tr, id, ms, ja, zh, vi)
 * - one-other: 1 vs many (en, de, es, fr, ta)
 * - one-few-other: Slavic 1 / 2–4 / 5+ including 11–14 (ru, uk)
 */
type CountNounStrategy = "invariant" | "one-few-other" | "one-other";

const COUNT_NOUN_STRATEGY: Record<Locale, CountNounStrategy> = {
  de: "one-other",
  en: "one-other",
  es: "one-other",
  fr: "one-other",
  id: "invariant",
  ja: "invariant",
  ms: "invariant",
  ru: "one-few-other",
  ta: "one-other",
  tr: "invariant",
  uk: "one-few-other",
  vi: "invariant",
  zh: "invariant"
};

const COUNTED_NOUNS: Record<
  Locale,
  Record<PostStatCountedKind, CountedNounForms>
> = {
  de: {
    bookmark: { one: "Lesezeichen", other: "Lesezeichen" },
    collect: { one: "Sammlung", other: "Sammlungen" },
    comment: { one: "Kommentar", other: "Kommentare" },
    like: { one: "Gefällt mir", other: "Gefällt mir" },
    quote: { one: "Zitat", other: "Zitate" },
    repost: { one: "Weiterleitung", other: "Weiterleitungen" },
    tip: { one: "Trinkgeld", other: "Trinkgelder" },
    view: { one: "Aufruf", other: "Aufrufe" }
  },
  en: {
    bookmark: { one: "Bookmark", other: "Bookmarks" },
    collect: { one: "Collect", other: "Collects" },
    comment: { one: "Comment", other: "Comments" },
    like: { one: "Like", other: "Likes" },
    quote: { one: "Quote", other: "Quotes" },
    repost: { one: "Repost", other: "Reposts" },
    tip: { one: "Tip", other: "Tips" },
    view: { one: "View", other: "Views" }
  },
  es: {
    bookmark: { one: "Marcador", other: "Marcadores" },
    collect: { one: "Colección", other: "Colecciones" },
    comment: { one: "Comentario", other: "Comentarios" },
    like: { one: "Me gusta", other: "Me gusta" },
    quote: { one: "Cita", other: "Citas" },
    repost: { one: "Republicación", other: "Republicaciones" },
    tip: { one: "Propina", other: "Propinas" },
    view: { one: "Visualización", other: "Visualizaciones" }
  },
  fr: {
    bookmark: { one: "Signet", other: "Signets" },
    collect: { one: "Collecte", other: "Collectes" },
    comment: { one: "Commentaire", other: "Commentaires" },
    like: { one: "J'aime", other: "J'aime" },
    quote: { one: "Citation", other: "Citations" },
    repost: { one: "Republication", other: "Republications" },
    tip: { one: "Pourboire", other: "Pourboires" },
    view: { one: "Vue", other: "Vues" }
  },
  id: {
    bookmark: { one: "Markah", other: "Markah" },
    collect: { one: "Koleksi", other: "Koleksi" },
    comment: { one: "Komentar", other: "Komentar" },
    like: { one: "Suka", other: "Suka" },
    quote: { one: "Kutipan", other: "Kutipan" },
    repost: { one: "Posting ulang", other: "Posting ulang" },
    tip: { one: "Sumbangan", other: "Sumbangan" },
    view: { one: "Tayangan", other: "Tayangan" }
  },
  ja: {
    bookmark: { one: "ブックマーク", other: "ブックマーク" },
    collect: { one: "コレクト", other: "コレクト" },
    comment: { one: "コメント", other: "コメント" },
    like: { one: "いいね", other: "いいね" },
    quote: { one: "引用", other: "引用" },
    repost: { one: "再投稿", other: "再投稿" },
    tip: { one: "チップ", other: "チップ" },
    view: { one: "表示", other: "表示" }
  },
  ms: {
    bookmark: { one: "Penanda", other: "Penanda" },
    collect: { one: "Koleksi", other: "Koleksi" },
    comment: { one: "Komen", other: "Komen" },
    like: { one: "Suka", other: "Suka" },
    quote: { one: "Petikan", other: "Petikan" },
    repost: { one: "Siaran semula", other: "Siaran semula" },
    tip: { one: "Sumbangan", other: "Sumbangan" },
    view: { one: "Tontonan", other: "Tontonan" }
  },
  ru: {
    bookmark: { few: "Закладки", one: "Закладка", other: "Закладок" },
    collect: { few: "Коллекции", one: "Коллекция", other: "Коллекций" },
    comment: { few: "Комментария", one: "Комментарий", other: "Комментариев" },
    like: { few: "Лайка", one: "Лайк", other: "Лайков" },
    quote: { few: "Цитаты", one: "Цитата", other: "Цитат" },
    repost: { few: "Репоста", one: "Репост", other: "Репостов" },
    tip: { few: "Чаевых", one: "Чаевые", other: "Чаевых" },
    view: { few: "Просмотра", one: "Просмотр", other: "Просмотров" }
  },
  ta: {
    bookmark: { one: "சேமிப்பு", other: "சேமிப்புகள்" },
    collect: { one: "சேகரிப்பு", other: "சேகரிப்புகள்" },
    comment: { one: "கருத்து", other: "கருத்துகள்" },
    like: { one: "விருப்பம்", other: "விருப்பங்கள்" },
    quote: { one: "மேற்கோள்", other: "மேற்கோள்கள்" },
    repost: { one: "மீள்பதிவு", other: "மீள்பதிவுகள்" },
    tip: { one: "வெகுமதி", other: "வெகுமதிகள்" },
    view: { one: "பார்வை", other: "பார்வைகள்" }
  },
  tr: {
    bookmark: { one: "Yer imi", other: "Yer imi" },
    collect: { one: "Koleksiyon", other: "Koleksiyon" },
    comment: { one: "Yorum", other: "Yorum" },
    like: { one: "Beğeni", other: "Beğeni" },
    quote: { one: "Alıntı", other: "Alıntı" },
    repost: { one: "Yeniden paylaşım", other: "Yeniden paylaşım" },
    tip: { one: "Bahşiş", other: "Bahşiş" },
    view: { one: "Gösterim", other: "Gösterim" }
  },
  uk: {
    bookmark: { few: "Закладки", one: "Закладка", other: "Закладок" },
    collect: { few: "Колекції", one: "Колекція", other: "Колекцій" },
    comment: { few: "Коментарі", one: "Коментар", other: "Коментарів" },
    like: { few: "Лайки", one: "Лайк", other: "Лайків" },
    quote: { few: "Цитати", one: "Цитата", other: "Цитат" },
    repost: { few: "Репости", one: "Репост", other: "Репостів" },
    tip: { few: "Чайових", one: "Чайові", other: "Чайових" },
    view: { few: "Перегляди", one: "Перегляд", other: "Переглядів" }
  },
  vi: {
    bookmark: { one: "Dấu trang", other: "Dấu trang" },
    collect: { one: "Thu thập", other: "Thu thập" },
    comment: { one: "Bình luận", other: "Bình luận" },
    like: { one: "Lượt thích", other: "Lượt thích" },
    quote: { one: "Trích dẫn", other: "Trích dẫn" },
    repost: { one: "Lượt đăng lại", other: "Lượt đăng lại" },
    tip: { one: "Tip", other: "Tip" },
    view: { one: "Lượt xem", other: "Lượt xem" }
  },
  zh: {
    bookmark: { one: "书签", other: "书签" },
    collect: { one: "收藏", other: "收藏" },
    comment: { one: "评论", other: "评论" },
    like: { one: "点赞", other: "点赞" },
    quote: { one: "引用", other: "引用" },
    repost: { one: "转发", other: "转发" },
    tip: { one: "打赏", other: "打赏" },
    view: { one: "浏览", other: "浏览" }
  }
};

const pluralRulesByLocale = new Map<Locale, Intl.PluralRules>();

const getPluralRules = (locale: Locale): Intl.PluralRules => {
  const cached = pluralRulesByLocale.get(locale);

  if (cached) {
    return cached;
  }

  const rules = new Intl.PluralRules(locale);
  pluralRulesByLocale.set(locale, rules);

  return rules;
};

export const getPostStatCountedLabel = (
  locale: Locale,
  kind: PostStatCountedKind,
  count: number
): string => {
  const forms = COUNTED_NOUNS[locale][kind];

  if (COUNT_NOUN_STRATEGY[locale] === "invariant") {
    return forms.one;
  }

  const category = getPluralRules(locale).select(count);

  if (category === "one") {
    return forms.one;
  }

  if (category === "few") {
    return forms.few ?? forms.other;
  }

  return forms.other;
};
