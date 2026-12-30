import { useAccount } from "wagmi";
import Web3Gate from "@/components/Common/Providers/Web3Gate";
import BackButton from "@/components/Shared/BackButton";
import NotLoggedIn from "@/components/Shared/NotLoggedIn";
import PageLayout from "@/components/Shared/PageLayout";
import WrongWallet from "@/components/Shared/Settings/WrongWallet";
import Skeleton from "@/components/Shared/Skeleton";
import Card from "@/components/Shared/UI/Card";
import CardHeader from "@/components/Shared/UI/CardHeader";
import {
  SETTINGS_CARD_HEADER_TITLE_CLASS,
  settingsPageLayoutProps
} from "@/helpers/designSystem";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import AccountManager from "./AccountManager";

const ManagerSettingsReady = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { address } = useAccount();
  const disabled = currentAccount?.owner !== address;

  if (!currentAccount) {
    return <NotLoggedIn variant="settings" />;
  }

  return (
    <PageLayout
      title={t("settings.managerPage.pageTitle")}
      {...settingsPageLayoutProps}
    >
      <Card>
        <CardHeader
          icon={<BackButton path="/settings" />}
          title={t("settings.managerPage.title")}
          titleAs="h1"
          titleClassName={SETTINGS_CARD_HEADER_TITLE_CLASS}
        />
        {disabled ? <WrongWallet /> : <AccountManager />}
      </Card>
    </PageLayout>
  );
};

const ManagerSettings = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();

  if (!currentAccount) {
    return <NotLoggedIn variant="settings" />;
  }

  return (
    <Web3Gate
      fallback={
        <PageLayout
          title={t("settings.managerPage.pageTitle")}
          {...settingsPageLayoutProps}
        >
          <Card>
            <CardHeader
              icon={<BackButton path="/settings" />}
              title={t("settings.managerPage.title")}
              titleAs="h1"
              titleClassName={SETTINGS_CARD_HEADER_TITLE_CLASS}
            />
            <div aria-busy="true" className="space-y-4 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4">
                  <Skeleton className="h-5 w-24 rounded" />
                  <Skeleton className="h-5 w-28 rounded" />
                </div>
                <Skeleton className="h-10 w-32 rounded-full" />
              </div>
              <div className="divide-y divide-border-default border-border-default border-t">
                {Array.from({ length: 2 }, (_, index) => (
                  <div
                    className="flex items-center justify-between gap-3 py-4"
                    key={`manager-gate-skeleton-${index}`}
                  >
                    <div className="flex items-center gap-3">
                      <Skeleton className="size-8 rounded-avatar" />
                      <div className="space-y-1.5">
                        <Skeleton className="h-4 w-32 rounded" />
                        <Skeleton className="h-3.5 w-40 rounded" />
                      </div>
                    </div>
                    <Skeleton className="h-9 w-20 rounded-full" />
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </PageLayout>
      }
    >
      <ManagerSettingsReady />
    </Web3Gate>
  );
};

export default ManagerSettings;
