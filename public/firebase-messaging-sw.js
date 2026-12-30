/* global importScripts, firebase, clients */
/* hey-fcm-sw v6 — data-only web push; only loan alerts carry a body */
importScripts(
  "https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js"
);
importScripts(
  "https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js"
);

firebase.initializeApp({
  apiKey: "YOUR_FIREBASE_API_KEY",
  appId: "YOUR_FIREBASE_APP_ID",
  authDomain: "your-firebase-project.firebaseapp.com",
  measurementId: "YOUR_MEASUREMENT_ID",
  messagingSenderId: "YOUR_SENDER_ID",
  projectId: "your-firebase-project",
  storageBucket: "your-firebase-project.firebasestorage.app"
});

// Throws where web push is missing; the offline page below still works there.
let messaging = null;
try {
  messaging = firebase.messaging();
} catch {}

const asString = (value) => {
  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

const readDataField = (data, ...keys) => {
  if (!data || typeof data !== "object") {
    return undefined;
  }

  for (const key of keys) {
    const value = asString(data[key]);
    if (value) {
      return value;
    }
  }

  return undefined;
};

const resolvePushPath = (data) => {
  const kind = readDataField(data, "kind");
  const postId = readDataField(data, "postId", "post_id");
  const groupAddress = readDataField(data, "groupAddress", "group_address");
  const actorAddress = readDataField(data, "actorAddress", "actor_address");

  if (kind === "tokenDistributed") {
    return "/wallet";
  }

  if (kind === "stockLoan") {
    return "/stock";
  }

  if (postId) {
    return `/posts/${postId}`;
  }

  if (groupAddress) {
    return `/g/${groupAddress}`;
  }

  if (actorAddress) {
    return `/account/${actorAddress}`;
  }

  return "/notifications";
};

/**
 * One post, one OS notification. A reply that tags you arrives as both a
 * comment and a mention push, a tagged quote as a quote and a mention; they
 * share one tag so the second replaces the first instead of stacking. Mirrors
 * `src/helpers/push/pushNotificationTag.ts`.
 */
const POST_PUSH_PRIORITY = { comment: 3, mention: 1, quote: 2 };

const normalizePushKind = (kind) =>
  (kind || "").toLowerCase().replace(/notification$/, "");

/** A newer loan alert replaces the older one, out loud: things got worse. */
const isLoanAlert = (data) =>
  normalizePushKind(readDataField(data, "kind")) === "stockloan";

const resolveNotificationTag = (data) => {
  if (isLoanAlert(data)) {
    return "stock-loan";
  }

  const kind = normalizePushKind(readDataField(data, "kind"));
  const postId = readDataField(data, "postId", "post_id");
  const stableId = readDataField(
    data,
    "notificationStableID",
    "notification_stable_id"
  );

  if (POST_PUSH_PRIORITY[kind] && postId) {
    return `post:${postId}`;
  }

  return stableId;
};

/** True when a more specific push for the same post is already on screen. */
const isOutrankedOnScreen = async (tag, data) => {
  const priority =
    POST_PUSH_PRIORITY[normalizePushKind(readDataField(data, "kind"))];

  if (!(tag && priority)) {
    return false;
  }

  try {
    const shown = await self.registration.getNotifications({ tag });

    return shown.some(
      (notification) =>
        (POST_PUSH_PRIORITY[
          normalizePushKind(readDataField(notification.data || {}, "kind"))
        ] || 0) > priority
    );
  } catch {
    return false;
  }
};

/* Offline page. Change the version whenever offline.html changes. */
const OFFLINE_CACHE = "hey-offline-v1";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(OFFLINE_CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" })))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => /^hey-(assets|offline)-/.test(key))
          .filter((key) => key !== OFFLINE_CACHE)
          .map((key) => caches.delete(key))
      );
      // Pages start downloading while the worker is still waking up.
      await self.registration.navigationPreload?.enable();
      await clients.claim();
    })()
  );
});

// Documents always come from the network; only a failed load shows the page.
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") {
    return;
  }

  event.respondWith(
    (async () => {
      try {
        return (await event.preloadResponse) || (await fetch(event.request));
      } catch {
        return (await caches.match(OFFLINE_URL)) || Response.error();
      }
    })()
  );
});

messaging?.onBackgroundMessage((payload) => {
  // Safety: if a notification payload sneaks through, FCM already displayed it.
  if (payload.notification?.title || payload.notification?.body) {
    return;
  }

  const data = payload.data || {};
  const title = asString(data.title) || "Hey";
  const body = asString(data.body);
  const tag = resolveNotificationTag(data);

  // A dot on the app icon; the app replaces it with the real count.
  self.navigator.setAppBadge?.().catch(() => {});

  return isOutrankedOnScreen(tag, data).then((outranked) =>
    outranked
      ? undefined
      : self.registration.showNotification(title, {
          ...(body ? { body } : {}),
          data,
          icon: "/logo.png",
          ...(tag ? { renotify: isLoanAlert(data), tag } : {})
        })
  );
});

const APP_REPLY_MS = 1000;

/** Asks an open Hey window to show the page itself, without a reload. */
const navigateInApp = (client, path) =>
  new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(false), APP_REPLY_MS);

    channel.port1.onmessage = () => {
      clearTimeout(timer);
      resolve(true);
    };
    client.postMessage({ path, type: "hey:push-navigate" }, [channel.port2]);
  });

const openFromNotification = async (path) => {
  const targetUrl = new URL(path, self.location.origin).href;
  const windows = await clients.matchAll({
    includeUncontrolled: true,
    type: "window"
  });
  const client =
    windows.find((item) => item.focused) ||
    windows.find((item) => item.visibilityState === "visible") ||
    windows[0];

  if (client) {
    try {
      const focused = await client.focus();

      if (await navigateInApp(focused, path)) {
        return;
      }

      // Rejects for a window this worker does not control.
      if (await focused.navigate(targetUrl)) {
        return;
      }
    } catch {}
  }

  await clients.openWindow(targetUrl);
};

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    openFromNotification(resolvePushPath(event.notification.data || {}))
  );
});
