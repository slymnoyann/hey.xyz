import BackButton from "@/components/Shared/BackButton";
import NotLoggedIn from "@/components/Shared/NotLoggedIn";
import PageLayout from "@/components/Shared/PageLayout";
import Card from "@/components/Shared/UI/Card";
import CardHeader from "@/components/Shared/UI/CardHeader";
import {
  SETTINGS_CARD_HEADER_TITLE_CLASS,
  settingsPageLayoutProps
} from "@/helpers/designSystem";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import List from "./List";

const MutedWordsSettings = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();

  if (!currentAccount) {
    return <NotLoggedIn variant="settings" />;
  }

  return (
    <PageLayout
      title={t("settings.mutedWords.pageTitle")}
      {...settingsPageLayoutProps}
    >
      <Card>
        <CardHeader
          icon={<BackButton path="/settings" />}
          title={t("settings.mutedWords.title")}
          titleAs="h1"
          titleClassName={SETTINGS_CARD_HEADER_TITLE_CLASS}
        />
        <List />
      </Card>
    </PageLayout>
  );
};

export default MutedWordsSettings;
