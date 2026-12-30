/**
 * Installing Hey to the home screen: what this browser can do, and whether it
 * is a good moment to ask. Kept tiny because Layout loads it up front.
 */

import { MOBILE_MAX_WIDTH_QUERY } from "@/helpers/mobileFeedPerformance";
import { scheduleIdle } from "@/helpers/scheduleIdle";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export type InstallMethod = "menu" | "native" | "share";

const DISMISS_KEY = "hey:install-app-dismissed-at";
const VISITED_KEY = "hey:install-app-visited";
const DISMISS_DAYS = 14;
/** In-app browsers (Instagram, Telegram, wallets, …) cannot install. */
const IN_APP_BROWSER =
  /FBAN|FBAV|FB_IAB|Instagram|Line\/|Twitter|TikTok|musical_ly|Snapchat|LinkedInApp|GSA\/|MetaMask|Telegram|; wv\)/i;

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installed = false;

/** The browser fires this once, early; hold it until the sheet asks. */
export const listenForInstallPrompt = (): (() => void) => {
  const handlePrompt = (event: Event) => {
    if (!isPhone()) {
      return;
    }

    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
  };
  const handleInstalled = () => {
    installed = true;
    deferredPrompt = null;
  };

  window.addEventListener("beforeinstallprompt", handlePrompt);
  window.addEventListener("appinstalled", handleInstalled);

  return () => {
    window.removeEventListener("beforeinstallprompt", handlePrompt);
    window.removeEventListener("appinstalled", handleInstalled);
  };
};

export const isPhone = (): boolean =>
  window.matchMedia(`${MOBILE_MAX_WIDTH_QUERY} and (pointer: coarse)`).matches;

const isStandalone = (): boolean =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as { standalone?: boolean }).standalone === true;

/**
 * The installed app gets the service worker even without push: it holds the
 * offline page. In a browser tab it stays a push-only download.
 */
export const registerInstalledAppWorker = (): (() => void) | undefined => {
  if (
    !import.meta.env.PROD ||
    !("serviceWorker" in navigator) ||
    !isStandalone()
  ) {
    return;
  }

  return scheduleIdle(
    () => {
      void navigator.serviceWorker
        .register("/firebase-messaging-sw.js", { scope: "/" })
        .catch(() => undefined);
    },
    { delayMs: 4000, timeoutMs: 4000 }
  );
};

export const resolveInstallMethod = (
  userAgent: string,
  hasNativePrompt: boolean
): InstallMethod | null => {
  if (IN_APP_BROWSER.test(userAgent)) {
    return null;
  }

  if (hasNativePrompt) {
    return "native";
  }

  if (/iPhone|iPod/.test(userAgent)) {
    // A web view inside another app has no Safari token and no share menu.
    return /Safari\//.test(userAgent) ? "share" : null;
  }

  // Chromium without the event means it is already installed or not allowed;
  // Firefox never fires it but installs from its menu.
  return /Android/.test(userAgent) && /Firefox\//.test(userAgent)
    ? "menu"
    : null;
};

export const getInstallMethod = (): InstallMethod | null =>
  installed || isStandalone() || !isPhone()
    ? null
    : resolveInstallMethod(navigator.userAgent, deferredPrompt !== null);

/** Opens the browser's own dialog. The event works only once. */
export const promptNativeInstall = async (): Promise<boolean> => {
  const event = deferredPrompt;
  deferredPrompt = null;

  if (!event) {
    return false;
  }

  await event.prompt();

  return (await event.userChoice).outcome === "accepted";
};

export const isInstallDismissed = (now = Date.now()): boolean => {
  try {
    const dismissedAt = Number(localStorage.getItem(DISMISS_KEY));

    return dismissedAt > 0 && now - dismissedAt < DISMISS_DAYS * 86_400_000;
  } catch {
    // Without storage a "no" could not be remembered, so never ask.
    return true;
  }
};

export const rememberInstallDismissed = (): void => {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    //
  }
};

/** True from the second visit on; marks this one. */
export const isReturningVisitor = (): boolean => {
  try {
    // One visit = one tab session, so a reload does not count as a return.
    const session = sessionStorage.getItem(VISITED_KEY);

    if (session) {
      return session === "returning";
    }

    const returning = localStorage.getItem(VISITED_KEY) !== null;
    localStorage.setItem(VISITED_KEY, "1");
    sessionStorage.setItem(VISITED_KEY, returning ? "returning" : "first");

    return returning;
  } catch {
    return false;
  }
};
