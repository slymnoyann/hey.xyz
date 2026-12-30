import { useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { broadcastCrossTabNotification } from "@/helpers/crossTabNotificationBus";
import { isWebPushConfigured } from "@/helpers/push/firebaseConfig";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { useNotificationStore } from "@/store/persisted/useNotificationStore";
import { useWebPushStore } from "@/store/persisted/useWebPushStore";

const WebPushBootstrap = () => {
  const navigate = useNavigate();
  const { locale } = useLocale();
  const { currentAccount } = useAccountStore();
  const accountAddress = currentAccount?.address;
  const accountKey = accountAddress?.toLowerCase();
  const { byAccount } = useWebPushStore();
  const { incrementNotificationRefreshSignal } = useNotificationStore();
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
  const lastSyncedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!accountAddress || !isWebPushConfigured() || !pushState.enabled) {
      return;
    }

    const syncKey = `${accountAddress.toLowerCase()}:${locale}:${pushState.enabled}`;

    if (lastSyncedKeyRef.current === syncKey) {
      return;
    }

    return scheduleIdle(
      () => {
        lastSyncedKeyRef.current = syncKey;
        void import("@/helpers/push/webPushController").then(
          ({ syncWebPushRegistration }) => {
            void syncWebPushRegistration(accountAddress, locale);
          }
        );
      },
      { timeoutMs: 2000 }
    );
  }, [accountAddress, locale, pushState.enabled]);

  useEffect(() => {
    if (!accountAddress || !isWebPushConfigured() || !pushState.enabled) {
      return;
    }

    let cancelled = false;
    let unsubscribe: (() => void) | null = null;

    void (async () => {
      const {
        isWebPushSupported,
        showForegroundPushNotification,
        subscribeForegroundPushMessages
      } = await import("@/helpers/push/webPushMessaging");

      if (!(await isWebPushSupported()) || cancelled) {
        return;
      }

      unsubscribe = await subscribeForegroundPushMessages((payload) => {
        incrementNotificationRefreshSignal();
        broadcastCrossTabNotification({ type: "indicator-refresh" });
        void showForegroundPushNotification(payload);
      });
    })();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [accountAddress, incrementNotificationRefreshSignal, pushState.enabled]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    const handleMessage = (event: MessageEvent) => {
      const data = event.data;

      if (
        !data ||
        typeof data !== "object" ||
        data.type !== "hey:push-navigate" ||
        typeof data.path !== "string"
      ) {
        return;
      }

      // Tells the worker the page is handled, so it does not reload it.
      event.ports[0]?.postMessage(true);
      navigate(data.path);
    };

    navigator.serviceWorker.addEventListener("message", handleMessage);

    return () => {
      navigator.serviceWorker.removeEventListener("message", handleMessage);
    };
  }, [navigate]);

  return null;
};

export default WebPushBootstrap;
