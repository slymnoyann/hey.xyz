import { useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { formatAssetAmount } from "@/helpers/bridge/format";
import type { BridgeRecord } from "@/helpers/bridge/transferRecord";
import { withToast } from "@/helpers/lazyToast";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import { bridgeTransferStore } from "@/store/persisted/useBridgeTransferStore";

/**
 * Follows what the bridge has sent from wherever the reader is, and says when it
 * has arrived. On the bridge itself the page shows it, so nothing is said twice.
 */
const useBridgeTransferNotices = () => {
  const navigate = useNavigate();
  const { locale, t } = useLocale();

  const announce = (record: BridgeRecord) => {
    const { others = [], state, to } = record;

    if (state !== "DONE" && state !== "FAILED" && state !== "REFUNDED") {
      return;
    }

    withToast((toast) => {
      const show =
        state === "DONE"
          ? toast.success
          : state === "REFUNDED"
            ? toast.info
            : toast.error;

      show(
        t(
          state === "DONE"
            ? "lifi.arrivedNotice"
            : state === "REFUNDED"
              ? "lifi.refunded"
              : "lifi.statusFailed"
        ),
        {
          action: {
            label: t("lifi.viewTransfer"),
            onClick: () => navigate(`/bridge?transfer=${record.id}`)
          },
          description:
            others.length > 0
              ? formatTranslation(t("lifi.networkCount"), {
                  count: others.length + 1
                })
              : `${formatAssetAmount(BigInt(to.amount), to.decimals, locale)} ${to.symbol} · ${to.chainName}`,
          // Long enough to reach for its button.
          duration: 8000
        }
      );
    });
  };
  const announceRef = useRef(announce);
  announceRef.current = announce;

  useEffect(() => {
    const track = () => {
      if (
        bridgeTransferStore
          .getState()
          .transfers.some(({ state }) => state === "PENDING")
      ) {
        void import("@/helpers/bridge/trackTransfers")
          .then(({ trackBridgeTransfers }) => trackBridgeTransfers())
          // Offline or a deploy in between: the next change tries again.
          .catch(() => undefined);
      }
    };

    track();

    return bridgeTransferStore.subscribe((now, before) => {
      if (now.transfers === before.transfers) {
        return;
      }

      track();

      if (now.isBridgeOpen) {
        return;
      }

      for (const record of now.transfers) {
        if (
          record.state !== "PENDING" &&
          before.transfers.some(
            ({ id, state }) => id === record.id && state === "PENDING"
          )
        ) {
          announceRef.current(record);
        }
      }
    });
  }, []);
};

export default useBridgeTransferNotices;
