import Spinner from "@/components/Shared/UI/Spinner";
import { useLocale } from "@/hooks/useLocale";

const FullPageLoader = () => {
  const { t } = useLocale();

  return (
    <output
      aria-label={t("common.brandLogoAlt")}
      className="grid h-dvh place-items-center"
      data-route-pending=""
    >
      <Spinner className="size-10" size="md" />
    </output>
  );
};

export default FullPageLoader;
