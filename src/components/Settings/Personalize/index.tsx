import NotLoggedIn from "@/components/Shared/NotLoggedIn";
import PageLayout from "@/components/Shared/PageLayout";
import { settingsPageLayoutProps } from "@/helpers/designSystem";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import PersonalizeSettingsForm from "./Form";

const PersonalizeSettings = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();

  if (!currentAccount) {
    return <NotLoggedIn variant="settings" />;
  }

  return (
    <PageLayout
      title={t("settings.personalizePage.pageTitle")}
      {...settingsPageLayoutProps}
    >
      <PersonalizeSettingsForm />
    </PageLayout>
  );
};

export default PersonalizeSettings;
