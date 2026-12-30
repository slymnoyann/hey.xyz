import {
  pushLoanAlerts,
  registerPushDevice,
  unregisterPushDevice
} from "@/helpers/push/pushBackendClient";
import {
  getNotificationPermission,
  isWebPushSupported,
  requestWebPushFcmToken
} from "@/helpers/push/webPushMessaging";
import { getFreshLensAccessToken } from "@/helpers/tokenManager";
import { hydrateAuthTokens } from "@/store/persisted/useAuthStore";
import { webPushStore } from "@/store/persisted/useWebPushStore";

type EnableWebPushResult =
  | "granted"
  | "denied"
  | "unsupported"
  | "unauthenticated"
  | "failed";

export const enableWebPushForAccount = async (
  accountId: string,
  language: string
): Promise<EnableWebPushResult> => {
  if (!(await isWebPushSupported())) {
    return "unsupported";
  }

  const { accessToken, refreshToken } = hydrateAuthTokens();

  if (!accessToken || !refreshToken) {
    return "unauthenticated";
  }

  const permission = getNotificationPermission();

  if (permission === "denied") {
    webPushStore.getState().setEnabled(accountId, false);
    return "denied";
  }

  try {
    const fcmToken = await requestWebPushFcmToken();

    if (!fcmToken) {
      const nextPermission = getNotificationPermission();
      if (nextPermission === "denied") {
        webPushStore.getState().setEnabled(accountId, false);
        return "denied";
      }

      return "failed";
    }

    const registered = await registerPushDevice({
      accessToken,
      accountId,
      fcmToken,
      language,
      refreshToken
    });

    if (!registered) {
      return "failed";
    }

    webPushStore.getState().setEnabled(accountId, true);
    webPushStore.getState().setFcmToken(accountId, fcmToken, language);
    return "granted";
  } catch {
    return "failed";
  }
};

export const disableWebPushForAccount = async (
  accountId: string
): Promise<void> => {
  const state = webPushStore.getState().getAccountPushState(accountId);
  const { accessToken } = hydrateAuthTokens();

  if (state.fcmToken) {
    await unregisterPushDevice({
      accessToken,
      accountId,
      fcmToken: state.fcmToken
    });
  }

  webPushStore.getState().setFcmToken(accountId, null, state.lastLanguage);
  webPushStore.getState().setEnabled(accountId, false);
};

/** Reads the account's loan alert setting, or saves `next` and returns it. */
export const resolveLoanAlerts = async (
  accountId: string,
  next?: boolean
): Promise<boolean> => {
  const accessToken = await getFreshLensAccessToken();

  if (!accessToken) {
    throw new Error("Not signed in");
  }

  return pushLoanAlerts({ accessToken, accountId, next });
};

export const syncWebPushRegistration = async (
  accountId: string,
  language: string
): Promise<void> => {
  const state = webPushStore.getState().getAccountPushState(accountId);

  if (!state.enabled) {
    return;
  }

  if (getNotificationPermission() !== "granted") {
    return;
  }

  const { accessToken, refreshToken } = hydrateAuthTokens();

  if (!accessToken || !refreshToken) {
    return;
  }

  try {
    const fcmToken = await requestWebPushFcmToken();

    if (!fcmToken) {
      return;
    }

    const languageChanged = state.lastLanguage !== language;
    const tokenChanged = state.fcmToken !== fcmToken;

    if (!languageChanged && !tokenChanged && state.fcmToken) {
      return;
    }

    const registered = await registerPushDevice({
      accessToken,
      accountId,
      fcmToken,
      language,
      refreshToken
    });

    if (registered) {
      webPushStore.getState().setFcmToken(accountId, fcmToken, language);
    }
  } catch {
    //
  }
};

export const unregisterWebPushOnSignOut = async (): Promise<void> => {
  const { byAccount } = webPushStore.getState();
  const { accessToken } = hydrateAuthTokens();

  await Promise.all(
    Object.entries(byAccount).map(async ([accountId, state]) => {
      if (!state.fcmToken) {
        return;
      }

      await unregisterPushDevice({
        accessToken,
        accountId,
        fcmToken: state.fcmToken
      });
    })
  );
};
