import { getInitialLocale } from "@/i18n/getInitialLocale";
import type { Locale } from "@/i18n/types";

/** Tiny map so feed helpers do not pull the full i18n catalog via getStoredTranslator. */
const DELETED_ACCOUNT_NAMES: Record<Locale, string> = {
  de: "Gelöschtes Konto",
  en: "Deleted Account",
  es: "Cuenta eliminada",
  fr: "Compte supprimé",
  id: "Akun Dihapus",
  ja: "削除されたアカウント",
  ms: "Akaun Dipadam",
  ru: "Удалённый аккаунт",
  ta: "நீக்கப்பட்ட கணக்கு",
  tr: "Silinmiş hesap",
  uk: "Видалений обліковий запис",
  vi: "Tài khoản đã xóa",
  zh: "已删除账号"
};

export const getDeletedAccountLabel = (): string =>
  DELETED_ACCOUNT_NAMES[getInitialLocale()] ?? DELETED_ACCOUNT_NAMES.en;
