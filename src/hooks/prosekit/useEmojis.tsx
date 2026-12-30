import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { mergeCustomEmojis } from "@/helpers/emojis/customEmojis";
import {
  EMOJI_COMPOSER_AUTOCOMPLETE_LIMIT,
  EMOJI_QUERY_STALE_MS
} from "@/helpers/emojis/emojiConstants";
import { filterEmojisByQuery } from "@/helpers/emojis/emojiSearch";
import { parseShortcodeEmojis } from "@/helpers/emojis/shortcodeEmojis";
import { useLocale } from "@/hooks/useLocale";
import { DEFAULT_LOCALE } from "@/i18n/config";
import type { Locale } from "@/i18n/types";
import type { Emoji } from "@/types/misc";

const GET_EMOJIS_QUERY_KEY = "getEmojis";

/** Picker data (categories, tags, search) vs. the small autocomplete payload. */
export type EmojiSource = "full" | "shortcodes";

const getEmojiDataUrl = (locale: Locale, source: EmojiSource) =>
  source === "shortcodes"
    ? `/emojis/shortcodes/${locale}.json`
    : `/emojis/${locale}.json`;

const readEmojiPayload = async (
  response: Response,
  source: EmojiSource
): Promise<Emoji[]> => {
  const payload: unknown = await response.json();

  return source === "shortcodes"
    ? parseShortcodeEmojis(payload)
    : (payload as Emoji[]);
};

const fetchEmojiData = async (
  locale: Locale,
  source: EmojiSource
): Promise<Emoji[]> => {
  const response = await fetch(getEmojiDataUrl(locale, source));

  if (response.ok) {
    return readEmojiPayload(response, source);
  }

  if (locale === DEFAULT_LOCALE) {
    throw new Error(`HTTP error! Status: ${response.status}`);
  }

  const fallbackResponse = await fetch(getEmojiDataUrl(DEFAULT_LOCALE, source));

  if (!fallbackResponse.ok) {
    throw new Error(`HTTP error! Status: ${fallbackResponse.status}`);
  }

  return readEmojiPayload(fallbackResponse, source);
};

interface UseEmojisOptions {
  enabled?: boolean;
  limit?: number;
  minQueryLength?: number;
  query?: string;
  source?: EmojiSource;
}

interface UseEmojisResult {
  allEmojis: Emoji[] | undefined;
  emojis: Emoji[];
  error: Error | null;
  isLoading: boolean;
}

const useEmojis = ({
  enabled = true,
  limit,
  minQueryLength = 0,
  query = "",
  source = "full"
}: UseEmojisOptions = {}): UseEmojisResult => {
  const { locale } = useLocale();
  const trimmedQuery = query.trim();
  const hasSearchQuery = trimmedQuery.length >= minQueryLength;

  const {
    data: allEmojis,
    error,
    isLoading
  } = useQuery<Emoji[]>({
    enabled,
    gcTime: EMOJI_QUERY_STALE_MS,
    queryFn: () => fetchEmojiData(locale, source),
    queryKey: [GET_EMOJIS_QUERY_KEY, locale, source],
    staleTime: EMOJI_QUERY_STALE_MS
  });

  const mergedEmojis = useMemo(
    () => (allEmojis ? mergeCustomEmojis(allEmojis) : undefined),
    [allEmojis]
  );

  const emojis = useMemo(() => {
    if (!mergedEmojis) {
      return [];
    }

    if (!hasSearchQuery) {
      return limit === undefined ? mergedEmojis : mergedEmojis.slice(0, limit);
    }

    return filterEmojisByQuery(mergedEmojis, trimmedQuery, limit);
  }, [hasSearchQuery, limit, mergedEmojis, trimmedQuery]);

  return {
    allEmojis: mergedEmojis,
    emojis,
    error: error as Error | null,
    isLoading: enabled && isLoading
  };
};

export { EMOJI_COMPOSER_AUTOCOMPLETE_LIMIT, GET_EMOJIS_QUERY_KEY };

export default useEmojis;
