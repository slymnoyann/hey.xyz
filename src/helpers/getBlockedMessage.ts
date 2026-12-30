import getAccount from "@/helpers//getAccount";
import type { TranslationKey } from "@/i18n/createTranslator";
import type { AccountFragment } from "@/indexer/generated";

type Translate = (key: TranslationKey) => string;

const formatMessage = (
  account: AccountFragment,
  key: TranslationKey,
  t: Translate
): string => {
  const { username } = getAccount(account);

  return t(key).replace("{username}", username);
};

export const getBlockedByMeMessage = (
  account: AccountFragment,
  t: Translate
): string => formatMessage(account, "account.blockedByMe", t);

export const getBlockedMeMessage = (
  account: AccountFragment,
  t: Translate
): string => formatMessage(account, "account.blockedMe", t);
