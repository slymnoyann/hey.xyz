import { createTranslator } from "@/i18n/createTranslator";
import { getInitialLocale } from "@/i18n/getInitialLocale";

export const getStoredTranslator = () => createTranslator(getInitialLocale());
