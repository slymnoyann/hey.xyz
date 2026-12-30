import { useEffect } from "react";
import { preloadToast, withToast } from "@/helpers/lazyToast";
import {
  claimNetworkToast,
  NETWORK_TOAST_ID
} from "@/helpers/notifyHeySessionOffline";
import { getStoredTranslator } from "@/i18n/getStoredTranslator";
import authenticatedApolloClient from "@/indexer/apollo/authenticatedClient";

/**
 * Every reader — guests included — sees one persistent notice while the
 * browser is offline, and on reconnect the queries on screen that read from
 * the network are refreshed so feeds don't stay stale until a manual pull.
 */
const useOfflineNotice = (): void => {
  useEffect(() => {
    const showOffline = () => {
      const message = getStoredTranslator()("common.network.offline");
      claimNetworkToast("network");

      withToast((toast) => {
        toast.warning(message, {
          duration: Number.POSITIVE_INFINITY,
          id: NETWORK_TOAST_ID
        });
      });
    };

    const handleOnline = () => {
      const message = getStoredTranslator()("common.network.backOnline");
      claimNetworkToast("network");

      withToast((toast) => {
        toast.success(message, { duration: 2500, id: NETWORK_TOAST_ID });
      });

      for (const query of authenticatedApolloClient
        .getObservableQueries("active")
        .values()) {
        const policy = query.options.fetchPolicy;

        if (policy === "cache-and-network" || policy === "network-only") {
          void query.refetch().catch(() => {});
        }
      }
    };

    // Once the connection is gone this can no longer be downloaded, and the
    // notice about it would never appear.
    preloadToast();

    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      showOffline();
    }

    window.addEventListener("offline", showOffline);
    window.addEventListener("online", handleOnline);

    return () => {
      window.removeEventListener("offline", showOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, []);
};

export default useOfflineNotice;
