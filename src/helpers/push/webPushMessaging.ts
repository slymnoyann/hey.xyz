import { type FirebaseApp, getApps, initializeApp } from "firebase/app";
import {
  getMessaging,
  getToken,
  isSupported,
  type Messaging,
  onMessage
} from "firebase/messaging";
import {
  getFirebaseVapidKey,
  getFirebaseWebConfig
} from "@/helpers/push/firebaseConfig";
import {
  isLoanAlertPush,
  isPushOutranked,
  resolvePushNotificationTag
} from "@/helpers/push/pushNotificationTag";

const FIREBASE_MESSAGING_SW_URL = "/firebase-messaging-sw.js";
const FIREBASE_MESSAGING_SW_SCOPE = "/";

let app: FirebaseApp | null = null;
let messaging: Messaging | null = null;
let swRegistration: ServiceWorkerRegistration | null = null;

const ensureFirebaseApp = (): FirebaseApp | null => {
  const config = getFirebaseWebConfig();

  if (!config) {
    return null;
  }

  if (app) {
    return app;
  }

  const existing = getApps()[0];
  app = existing ?? initializeApp(config);
  return app;
};

export const isWebPushSupported = async (): Promise<boolean> => {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return false;
  }

  try {
    return await isSupported();
  } catch {
    return false;
  }
};

export const getNotificationPermission = (): NotificationPermission | null => {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return null;
  }

  return Notification.permission;
};

const ensureMessagingServiceWorker =
  async (): Promise<ServiceWorkerRegistration | null> => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      return null;
    }

    if (swRegistration) {
      return swRegistration;
    }

    swRegistration = await navigator.serviceWorker.register(
      FIREBASE_MESSAGING_SW_URL,
      { scope: FIREBASE_MESSAGING_SW_SCOPE }
    );

    await navigator.serviceWorker.ready;
    // Pick up SW edits (e.g. duplicate-notification fixes) without a manual unregister.
    void swRegistration.update();
    return swRegistration;
  };

const getFirebaseMessaging = async (): Promise<Messaging | null> => {
  if (!(await isWebPushSupported())) {
    return null;
  }

  const firebaseApp = ensureFirebaseApp();

  if (!firebaseApp) {
    return null;
  }

  if (!messaging) {
    messaging = getMessaging(firebaseApp);
  }

  return messaging;
};

export const requestWebPushFcmToken = async (): Promise<string | null> => {
  const messagingInstance = await getFirebaseMessaging();

  if (!messagingInstance) {
    return null;
  }

  // Before the service worker: iPhone only asks shortly after the tap, and
  // installing the worker can take longer than that.
  if (Notification.permission !== "granted") {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      return null;
    }
  }

  const registration = await ensureMessagingServiceWorker();

  if (!registration) {
    return null;
  }

  const vapidKey = getFirebaseVapidKey();
  const token = await getToken(messagingInstance, {
    serviceWorkerRegistration: registration,
    ...(vapidKey ? { vapidKey } : {})
  });

  return token || null;
};

interface ForegroundPushPayload {
  data: Record<string, string>;
  notification: {
    body?: string;
    title?: string;
  };
}

export const showForegroundPushNotification = async (
  payload: ForegroundPushPayload
): Promise<void> => {
  if (
    typeof Notification === "undefined" ||
    Notification.permission !== "granted"
  ) {
    return;
  }

  const title =
    payload.notification.title?.trim() || payload.data.title?.trim() || "Hey";
  const body =
    payload.notification.body?.trim() || payload.data.body?.trim() || "";
  const tag = resolvePushNotificationTag(payload.data);
  const options: NotificationOptions = {
    ...(body ? { body } : {}),
    data: payload.data,
    icon: "/logo.png",
    ...(tag ? { renotify: isLoanAlertPush(payload.data.kind), tag } : {})
  };

  const registration = await ensureMessagingServiceWorker();

  if (registration) {
    if (tag) {
      const shown = await registration
        .getNotifications({ tag })
        .catch(() => [] as Notification[]);

      if (
        isPushOutranked(
          payload.data.kind,
          shown.map(
            (notification) =>
              (notification.data as { kind?: string } | null)?.kind
          )
        )
      ) {
        return;
      }
    }

    await registration.showNotification(title, options);
    return;
  }

  new Notification(title, options);
};

export const subscribeForegroundPushMessages = async (
  onPayload: (payload: ForegroundPushPayload) => void
): Promise<(() => void) | null> => {
  const messagingInstance = await getFirebaseMessaging();

  if (!messagingInstance) {
    return null;
  }

  return onMessage(messagingInstance, (payload) => {
    const data = (payload.data ?? {}) as Record<string, string>;
    onPayload({
      data,
      notification: {
        body: payload.notification?.body ?? data.body,
        title: payload.notification?.title ?? data.title
      }
    });
  });
};
