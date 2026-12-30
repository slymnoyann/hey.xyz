import { isCrawler } from "@/helpers/isCrawler";
import { shouldTranslatePostContent } from "@/helpers/translate/detectPostContentLanguage";
import {
  isPostTranslationSkipped,
  readCachedPostTranslation,
  requestPostTranslation
} from "@/helpers/translate/postTranslationService";
import type { Locale } from "@/i18n/types";

/** First screen of the feed. Off-screen cards translate when they become visible. */
const WARM_FEED_TRANSLATION_LIMIT = 8;

export const warmFeedTranslations = async (
  contents: readonly string[],
  locale: Locale
): Promise<void> => {
  // A crawler indexes what people wrote, in the language they wrote it in.
  if (isCrawler()) {
    return;
  }

  const pending = contents
    .slice(0, WARM_FEED_TRANSLATION_LIMIT)
    .filter((content) => {
      if (!shouldTranslatePostContent(content, locale)) {
        return false;
      }

      if (isPostTranslationSkipped(content, locale)) {
        return false;
      }

      return !readCachedPostTranslation(content, locale);
    });

  if (pending.length === 0) {
    return;
  }

  // Going through the shared request queue instead of firing standalone batches
  // means a post that becomes visible mid-warmup joins the in-flight request
  // rather than triggering a second paid translation of the same content.
  await Promise.allSettled(
    pending.map((content) => requestPostTranslation(content, locale))
  );
};
