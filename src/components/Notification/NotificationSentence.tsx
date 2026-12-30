import { memo } from "react";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";
import { formatTranslation } from "@/i18n/formatTranslation";
import type { Locale } from "@/i18n/types";
import type { AccountLike } from "@/types/lensFragments";
import { NotificationAccountName } from "./Account";

interface NotificationSentenceProps {
  /** Who did it, the latest first, each once. */
  accounts: readonly AccountLike[];
  /** What two or more people did: many languages bend the verb. */
  many?: TranslationKey;
  /** What one did, as a whole sentence without its subject. */
  one: TranslationKey;
  values?: Record<string, string>;
}

/** Written without spaces between words. */
const JOINED_LOCALES: ReadonlySet<Locale> = new Set(["ja", "zh"]);

/**
 * "Ada liked your post", "Ada and Bo liked your post", "Ada and 4 others liked
 * your post". The names come first in every language, so what follows is one
 * text per kind, never a sentence put together from halves.
 */
const NotificationSentence = ({
  accounts,
  many,
  one,
  values = {}
}: NotificationSentenceProps) => {
  const { locale, t } = useLocale();
  const [first, second] = accounts;
  const others = many ? accounts.length - 1 : 0;
  const gap = JOINED_LOCALES.has(locale) ? "" : " ";
  // In Japanese the particle belongs to the name.
  const afterName = locale === "ja" ? "" : " ";

  if (!first) {
    return null;
  }

  if (!many || others < 1 || !second) {
    return (
      <>
        <NotificationAccountName account={first} />
        {`${afterName}${formatTranslation(t(one), values)}`}
      </>
    );
  }

  const what = formatTranslation(t(many), values);

  if (others === 1) {
    const [before = "", after = ""] = t("notifications.andName").split(
      "{name}"
    );

    return (
      <>
        <NotificationAccountName account={first} />
        {`${afterName}${before}`}
        <NotificationAccountName account={second} />
        {`${after}${gap}${what}`}
      </>
    );
  }

  return (
    <>
      <NotificationAccountName account={first} />
      {`${afterName}${formatTranslation(t("notifications.andOthers"), {
        count: formatLocaleNumber(others, {}, locale)
      })}${gap}${what}`}
    </>
  );
};

export default memo(NotificationSentence);
