import BackButton from "@/components/Shared/BackButton";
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
import LanguageTranslationPreferences from "./TranslationPreferences";

const LanguageSettings = () => {
  const { currentAccount } = useAccountStore();
  const { t } = useLocale();

  // Language is a device preference, so guests can change it too.
  return (
    <PageLayout title={t("language.title")} {...settingsPageLayoutProps}>
      <Card>
        <CardHeader
          icon={<BackButton path={currentAccount ? "/settings" : "/"} />}
          title={t("language.title")}
          titleAs="h1"
          titleClassName={SETTINGS_CARD_HEADER_TITLE_CLASS}
        />
        <List />
        <LanguageTranslationPreferences />
      </Card>
    </PageLayout>
  );
};

export default LanguageSettings;
