import { CheckIcon } from "@heroicons/react/24/solid";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { useLocale } from "@/hooks/useLocale";
import { SUPPORTED_LOCALES } from "@/i18n/config";

const LanguageList = () => {
  const { locale, setLocale, t } = useLocale();

  const handleSelectLocale = (id: (typeof SUPPORTED_LOCALES)[number]["id"]) => {
    hapticSelection();
    setLocale(id);
  };

  return (
    <div>
      <p className="divider px-5 py-3 text-sm text-text-secondary">
        {t("language.description")}
      </p>
      {SUPPORTED_LOCALES.map((option, index) => (
        <button
          aria-current={locale === option.id ? "true" : undefined}
          aria-label={`${option.nativeName} (${t(option.labelKey)})`}
          aria-pressed={locale === option.id}
          className={cn(
            "flex min-h-11 w-full items-center justify-between gap-3 px-5 py-2.5 text-left text-text-primary",
            "transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover",
            index === SUPPORTED_LOCALES.length - 1 ? null : "divider"
          )}
          key={option.id}
          onClick={() => handleSelectLocale(option.id)}
          type="button"
        >
          <span className="flex min-w-0 flex-col">
            <span
              className={locale === option.id ? "font-semibold" : undefined}
              lang={option.id}
            >
              {option.nativeName}
            </span>
            <span className="truncate text-text-secondary text-xs">
              {t(option.labelKey)}
            </span>
          </span>
          {locale === option.id ? (
            <CheckIcon
              aria-hidden
              className="size-icon-lg shrink-0 text-brand-500"
            />
          ) : null}
        </button>
      ))}
    </div>
  );
};

export default LanguageList;
