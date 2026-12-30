import { Link } from "react-router";
import { useLocale } from "@/hooks/useLocale";
import List from "./List";

const LENS_ACCOUNT_MANAGER_DOCS_URL = "https://lens.xyz/docs/protocol";

const Managers = () => {
  const { t } = useLocale();

  return (
    <div className="pt-2">
      <div className="mx-4 mb-4 text-sm text-text-secondary sm:mx-5 sm:mb-5">
        {t("settings.managerPage.managersIntro")}{" "}
        <Link
          className="font-medium text-brand-text hover:underline"
          rel="noreferrer noopener"
          target="_blank"
          to={LENS_ACCOUNT_MANAGER_DOCS_URL}
        >
          {t("settings.managerPage.docsLink")}
        </Link>
      </div>
      <div className="divider" />
      <List />
    </div>
  );
};

export default Managers;
