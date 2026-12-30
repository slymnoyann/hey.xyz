import NotLoggedIn from "@/components/Shared/NotLoggedIn";
import PageLayout from "@/components/Shared/PageLayout";
import { settingsPageLayoutProps } from "@/helpers/designSystem";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import Tokens from "./Tokens";

const DeveloperSettings = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();

  if (!currentAccount) {
    return <NotLoggedIn variant="settings" />;
  }

  return (
    <PageLayout
      title={t("settings.developerPage.pageTitle")}
      {...settingsPageLayoutProps}
    >
      <Tokens />
    </PageLayout>
  );
};

export default DeveloperSettings;
