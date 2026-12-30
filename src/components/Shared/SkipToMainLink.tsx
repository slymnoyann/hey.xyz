import { useLocale } from "@/hooks/useLocale";

const SkipToMainLink = () => {
  const { t } = useLocale();

  return (
    <a
      className="sr-only outline-hidden focus:not-sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-4 focus-visible:left-4 focus-visible:z-toast focus-visible:rounded-control focus-visible:bg-surface-chrome focus-visible:px-4 focus-visible:py-2 focus-visible:font-semibold focus-visible:text-sm focus-visible:shadow-elevated"
      href="#_hey_"
    >
      {t("common.accessibility.skipToMain")}
    </a>
  );
};

export default SkipToMainLink;
