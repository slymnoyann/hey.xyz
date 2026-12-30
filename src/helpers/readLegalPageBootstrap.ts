import { isLocale } from "@/i18n/isLocale";
import type { PageContentSource } from "@/i18n/locales/pages/pageContent";

interface LegalPageBootstrap {
  content: unknown;
  locale: string;
  page: string;
}

export const readLegalPageBootstrap = (): LegalPageBootstrap | null => {
  if (typeof document === "undefined") {
    return null;
  }

  const raw = document.getElementById("__HEY_LEGAL_PAGE__")?.textContent;

  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as LegalPageBootstrap;

    if (
      !parsed ||
      typeof parsed.page !== "string" ||
      typeof parsed.locale !== "string" ||
      !parsed.content ||
      typeof parsed.content !== "object"
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
};

export const seedLegalPageBootstrap = <T>(
  source: PageContentSource<T>
): void => {
  if (!source.id) {
    return;
  }

  const bootstrap = readLegalPageBootstrap();

  if (
    !bootstrap ||
    bootstrap.page !== source.id ||
    !isLocale(bootstrap.locale)
  ) {
    return;
  }

  source.seed(bootstrap.locale, bootstrap.content as T);
};
