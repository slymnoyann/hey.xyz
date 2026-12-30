import Web3Gate from "@/components/Common/Providers/Web3Gate";
import BackButton from "@/components/Shared/BackButton";
import NotLoggedIn from "@/components/Shared/NotLoggedIn";
import PageLayout from "@/components/Shared/PageLayout";
import Skeleton from "@/components/Shared/Skeleton";
import Card from "@/components/Shared/UI/Card";
import CardHeader from "@/components/Shared/UI/CardHeader";
import {
  SETTINGS_CARD_HEADER_TITLE_CLASS,
  settingsPageLayoutProps
} from "@/helpers/designSystem";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import SuperFollow from "./SuperFollow";

const MonetizeSettings = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();

  if (!currentAccount) {
    return <NotLoggedIn variant="settings" />;
  }

  return (
    <Web3Gate
      fallback={
        <PageLayout
          title={t("settings.monetizePage.pageTitle")}
          {...settingsPageLayoutProps}
        >
          <Card>
            <CardHeader
              icon={<BackButton path="/settings" />}
              title={t("settings.monetizePage.superFollow")}
              titleAs="h1"
              titleClassName={SETTINGS_CARD_HEADER_TITLE_CLASS}
            />
            <div aria-busy="true" className="space-y-4 p-4 sm:p-5">
              <Skeleton className="h-4 w-4/5 rounded" />
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-16 rounded" />
                <Skeleton className="h-11 w-full rounded-control" />
              </div>
              <div className="flex justify-end">
                <Skeleton className="h-10 w-28 rounded-full" />
              </div>
            </div>
          </Card>
        </PageLayout>
      }
    >
      <PageLayout
        title={t("settings.monetizePage.pageTitle")}
        {...settingsPageLayoutProps}
      >
        <SuperFollow />
      </PageLayout>
    </Web3Gate>
  );
};

export default MonetizeSettings;
