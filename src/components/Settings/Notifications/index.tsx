import { useEffect, useState } from "react";
import LoanAlerts from "@/components/Settings/Notifications/LoanAlerts";
import ToggleRow from "@/components/Settings/Notifications/ToggleRow";
import BackButton from "@/components/Shared/BackButton";
import NotLoggedIn from "@/components/Shared/NotLoggedIn";
import PageLayout from "@/components/Shared/PageLayout";
import Card from "@/components/Shared/UI/Card";
import CardHeader from "@/components/Shared/UI/CardHeader";
import { FieldError } from "@/components/Shared/UI/FieldError";
import {
  SETTINGS_CARD_HEADER_TITLE_CLASS,
  settingsPageLayoutProps
} from "@/helpers/designSystem";
import { isWebPushConfigured } from "@/helpers/push/firebaseConfig";
import {
  disableWebPushForAccount,
  enableWebPushForAccount
} from "@/helpers/push/webPushController";
import {
  getNotificationPermission,
  isWebPushSupported
} from "@/helpers/push/webPushMessaging";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { useWebPushStore } from "@/store/persisted/useWebPushStore";

const NotificationsSettings = () => {
  const { locale, t } = useLocale();
  const { currentAccount } = useAccountStore();
  const accountAddress = currentAccount?.address;
  const accountKey = accountAddress?.toLowerCase();
  const { byAccount } = useWebPushStore();
  const pushState = accountKey
    ? (byAccount[accountKey] ?? {
        enabled: false,
        fcmToken: null,
        lastLanguage: null,
        promptSnoozedUntil: null
      })
    : {
        enabled: false,
        fcmToken: null,
        lastLanguage: null,
        promptSnoozedUntil: null
      };
  const [supported, setSupported] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [errorKey, setErrorKey] = useState<
    null | "denied" | "failed" | "unsupported" | "unauthenticated"
  >(null);

  useEffect(() => {
    void isWebPushSupported().then(setSupported);
  }, []);

  if (!currentAccount || !accountAddress) {
    return <NotLoggedIn variant="settings" />;
  }

  const permission = getNotificationPermission();
  const configured = isWebPushConfigured();
  const canToggle = configured && supported && permission !== "denied";
  const isOn = pushState.enabled && permission === "granted";

  const handleToggle = async (nextEnabled: boolean) => {
    setIsUpdating(true);
    setErrorKey(null);

    if (nextEnabled) {
      const result = await enableWebPushForAccount(accountAddress, locale);

      if (result !== "granted") {
        setErrorKey(result);
      }
    } else {
      await disableWebPushForAccount(accountAddress);
    }

    setIsUpdating(false);
  };

  return (
    <PageLayout
      title={t("settings.notificationsPage.pageTitle")}
      {...settingsPageLayoutProps}
    >
      <Card>
        <CardHeader
          icon={<BackButton path="/settings" />}
          title={t("settings.notificationsPage.title")}
          titleAs="h1"
          titleClassName={SETTINGS_CARD_HEADER_TITLE_CLASS}
        />
        <div className="space-y-3 p-4 sm:p-5">
          <ToggleRow
            description={t("settings.notificationsPage.pushDescription")}
            disabled={!canToggle || isUpdating}
            on={isOn}
            setOn={(next) => {
              void handleToggle(next);
            }}
            title={t("settings.notificationsPage.pushTitle")}
          />
          {configured ? null : (
            <p className="text-sm text-text-secondary">
              {t("settings.notificationsPage.notConfigured")}
            </p>
          )}
          {configured && !supported ? (
            <p className="text-sm text-text-secondary">
              {t("settings.notificationsPage.unsupported")}
            </p>
          ) : null}
          {permission === "denied" ? (
            <p className="text-sm text-text-secondary">
              {t("settings.notificationsPage.permissionDenied")}
            </p>
          ) : null}
          {errorKey === "failed" || errorKey === "unauthenticated" ? (
            <FieldError
              message={t("settings.notificationsPage.enableFailed")}
            />
          ) : null}
          {isOn && !isUpdating ? (
            <LoanAlerts accountAddress={accountAddress} />
          ) : null}
        </div>
      </Card>
    </PageLayout>
  );
};

export default NotificationsSettings;
