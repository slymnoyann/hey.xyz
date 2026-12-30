import Select from "@/components/Shared/UI/Select";
import Toggle from "@/components/Shared/UI/Toggle";
import { Caption } from "@/components/Shared/UI/Typography";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";
import { SUPPORTED_LOCALES } from "@/i18n/config";
import { useTranslationPreferences } from "@/store/persisted/useTranslationPreferencesStore";

const ROW_CLASS =
  "flex min-h-11 w-full items-start justify-between gap-4 px-5 py-3 text-text-primary";

const LABEL_COLUMN_CLASS = "min-w-0 flex-1 space-y-0.5";

const LanguageTranslationPreferences = () => {
  const { t } = useLocale();
  const {
    autoTranslate,
    neverTranslateFrom,
    setAutoTranslate,
    setNeverTranslateFrom,
    setSkipKnownLanguages,
    skipKnownLanguages
  } = useTranslationPreferences();

  const neverTranslateOptions = [
    {
      label: t("language.translation.off"),
      selected: neverTranslateFrom === null,
      value: ""
    },
    ...SUPPORTED_LOCALES.map((option) => ({
      label: option.nativeName,
      selected: neverTranslateFrom === option.id,
      value: option.id
    }))
  ];

  const handleNeverTranslateChange = (value: string) => {
    setNeverTranslateFrom(value === "" ? null : value);
  };

  return (
    <div className="divider">
      <h3 className="px-5 pt-4 pb-2 font-semibold text-sm text-text-primary">
        {t("language.translation.title")}
      </h3>
      <div className={ROW_CLASS}>
        <div className={LABEL_COLUMN_CLASS}>
          <span className="block font-medium text-sm">
            {t("language.translation.autoTranslate")}
          </span>
          <Caption className="block leading-snug">
            {t("language.translation.autoTranslateHint")}
          </Caption>
        </div>
        <Toggle
          ariaLabel={t("language.translation.autoTranslate")}
          on={autoTranslate}
          setOn={setAutoTranslate}
        />
      </div>
      <div
        className={cn(
          ROW_CLASS,
          !autoTranslate && "opacity-60 transition-opacity duration-150"
        )}
      >
        <div className={LABEL_COLUMN_CLASS}>
          <span className="block font-medium text-sm">
            {t("language.translation.skipKnownLanguages")}
          </span>
          <Caption className="block leading-snug">
            {t("language.translation.skipKnownLanguagesHint")}
          </Caption>
        </div>
        <Toggle
          ariaLabel={t("language.translation.skipKnownLanguages")}
          disabled={!autoTranslate}
          on={skipKnownLanguages}
          setOn={setSkipKnownLanguages}
        />
      </div>
      <div className={`${ROW_CLASS} divider`}>
        <div className={LABEL_COLUMN_CLASS}>
          <span className="block font-medium text-sm">
            {t("language.translation.neverTranslateFrom")}
          </span>
          <Caption className="block leading-snug">
            {t("language.translation.neverTranslateFromHint")}
          </Caption>
        </div>
        <Select
          ariaLabel={t("language.translation.neverTranslateFrom")}
          className="max-w-44 shrink-0"
          onChange={handleNeverTranslateChange}
          options={neverTranslateOptions}
        />
      </div>
    </div>
  );
};

export default LanguageTranslationPreferences;
