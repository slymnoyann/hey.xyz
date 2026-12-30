import { useLocale } from "@/hooks/useLocale";
import List from "./List";

const Managed = () => {
  const { t } = useLocale();

  return (
    <div className="pt-2">
      <div className="mx-4 mb-4 text-sm text-text-secondary sm:mx-5 sm:mb-5">
        {t("settings.managerPage.managedIntro")}
      </div>
      <div className="divider" />
      <div className="mx-5 my-3">
        <List />
      </div>
    </div>
  );
};

export default Managed;
