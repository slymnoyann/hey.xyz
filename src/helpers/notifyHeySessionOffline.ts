import { withToast } from "@/helpers/lazyToast";
import { getStoredTranslator } from "@/i18n/getStoredTranslator";

/**
 * One toast slot for "no connection", shared by the signed-in session check
 * (Layout) and the browser offline notice (useOfflineNotice), so an offline
 * reader never sees two stacked warnings. `owner` records who last wrote the
 * slot, so the session check clearing its warning cannot dismiss the
 * "back online" note the offline notice just showed.
 */
export const NETWORK_TOAST_ID = "hey-network-offline";

let owner: "network" | "session" | null = null;

export const claimNetworkToast = (nextOwner: "network" | "session"): void => {
  owner = nextOwner;
};

export const notifyHeySessionOffline = (): void => {
  const message = getStoredTranslator()("common.session.offline");
  claimNetworkToast("session");

  withToast((toast) => {
    toast.warning(message, {
      duration: 8000,
      id: NETWORK_TOAST_ID
    });
  });
};

export const dismissHeySessionOfflineToast = (): void => {
  if (owner !== "session") {
    return;
  }

  owner = null;
  withToast((toast) => {
    toast.dismiss(NETWORK_TOAST_ID);
  });
};
