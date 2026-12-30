import { hasTranslatableText } from "@/helpers/translate/detectPostContentLanguage";
import {
  classifyTranslationError,
  isTranslationEqualToSource,
  readCachedPostTranslation,
  requestPostTranslation,
  type TranslationErrorKind
} from "@/helpers/translate/postTranslationService";
import type { Locale } from "@/i18n/types";
import { postManualTranslationStore } from "@/store/non-persisted/post/usePostManualTranslationStore";

type ManualPostTranslationOutcome =
  | "cached"
  | "failed"
  | "no-content"
  | "skipped"
  | "translated"
  | "unchanged";

export const triggerManualPostTranslation = async (
  postId: string,
  content: string,
  locale: Locale,
  options: {
    context?: string;
    onError?: (kind: TranslationErrorKind) => void;
    skipRequestSignal?: boolean;
  } = {}
): Promise<ManualPostTranslationOutcome> => {
  const trimmed = content.trim();

  if (!trimmed) {
    return "no-content";
  }

  if (!options.skipRequestSignal) {
    postManualTranslationStore.getState().requestTranslation(postId);
  }

  const cached = readCachedPostTranslation(trimmed, locale);

  if (cached && !isTranslationEqualToSource(cached, trimmed)) {
    postManualTranslationStore.getState().applyTranslation(postId, cached);
    return "cached";
  }

  try {
    const result = await requestPostTranslation(trimmed, locale, {
      confirmLanguage: true,
      context: options.context,
      immediate: true,
      manual: true
    });

    if (isTranslationEqualToSource(result.translatedContent, trimmed)) {
      postManualTranslationStore.getState().failTranslation(postId);

      // The warning is the model's verdict, and only when it names the
      // reader's language. A heuristic skip or a copied foreign sentence is
      // not that verdict.
      if (result.sourceLocale === locale) {
        return "unchanged";
      }

      return "skipped";
    }

    postManualTranslationStore
      .getState()
      .applyTranslation(postId, result.translatedContent);
    return "translated";
  } catch (error) {
    options.onError?.(classifyTranslationError(error));
    postManualTranslationStore.getState().failTranslation(postId);
    return "failed";
  }
};

export const canOfferManualPostTranslation = (
  content: string,
  _locale: Locale
): boolean => {
  const trimmed = content.trim();

  return Boolean(trimmed && hasTranslatableText(trimmed));
};

export const hasCachedPostTranslationForLocale = (
  content: string,
  locale: Locale
): boolean => {
  const trimmed = content.trim();
  const cached = readCachedPostTranslation(trimmed, locale);

  return Boolean(cached && !isTranslationEqualToSource(cached, trimmed));
};
