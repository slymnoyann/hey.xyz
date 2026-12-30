import { useLocale } from "@/hooks/useLocale";
import PageLayout from "./PageLayout";
import SiteError from "./SiteError";

const Custom500 = () => {
  const { t } = useLocale();

  return (
    <PageLayout noIndex title={t("shared.error.pageTitle")}>
      <SiteError />
    </PageLayout>
  );
};

export default Custom500;
