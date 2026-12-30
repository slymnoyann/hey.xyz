import type { TranslationKey } from "@/i18n/createTranslator";
import { getStoredTranslator } from "@/i18n/getStoredTranslator";

const PUBLICATION_TYPE_KEYS: Record<string, TranslationKey> = {
  Comment: "post.publicationType.comment",
  Post: "post.publicationType.post",
  Quote: "post.publicationType.quote",
  Repost: "post.publicationType.repost"
};

const getPublicationTypeLabel = (typename: string): string => {
  const key = PUBLICATION_TYPE_KEYS[typename];

  if (!key) {
    return typename;
  }

  return getStoredTranslator()(key);
};

export default getPublicationTypeLabel;
