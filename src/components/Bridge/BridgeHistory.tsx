import { ClockIcon } from "@heroicons/react/24/outline";
import Modal from "@/components/Shared/UI/Modal";
import { historyDays } from "@/helpers/bridge/historyDays";
import type { BridgeRecord } from "@/helpers/bridge/transferRecord";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNotificationDayLabel } from "@/helpers/intl/formatLocaleDateTime";
import { useLocale } from "@/hooks/useLocale";
import { bridgeTransferStore } from "@/store/persisted/useBridgeTransferStore";
import TransferRow from "./TransferRow";

/** Everything sent from this browser, newest first. */
const BridgeHistory = ({
  onClose,
  onOpen,
  records
}: {
  onClose: () => void;
  onOpen: (id: string) => void;
  records: BridgeRecord[];
}) => {
  const { locale, t } = useLocale();
  const ended = records.filter(({ state }) => state !== "PENDING");

  return (
    <Modal onClose={onClose} show size="sm" title={t("lifi.history")}>
      {records.length === 0 ? (
        <div className="flex min-h-72 flex-col items-center justify-center gap-3 px-8 text-center">
          <span
            aria-hidden
            className="flex size-14 items-center justify-center rounded-full bg-brand-500/10 text-brand-text"
          >
            <ClockIcon className="size-icon-2xl" />
          </span>
          <p className="font-semibold text-base text-text-primary">
            {t("lifi.historyEmpty")}
          </p>
          <p className="text-balance text-sm text-text-secondary">
            {t("lifi.historyEmptyHint")}
          </p>
        </div>
      ) : (
        <>
          {historyDays(records).map((day) => (
            <section className="px-1 pt-3 sm:px-2" key={day.key}>
              <h3 className="px-3 font-medium text-text-secondary text-xs">
                {day.name === "date"
                  ? formatLocaleNotificationDayLabel(day.key, locale)
                  : t(`notifications.${day.name}`)}
              </h3>
              <ul className="mt-0.5">
                {day.records.map((record) => (
                  <li key={record.id}>
                    <TransferRow
                      className="rounded-control px-3 py-2"
                      onClick={() => {
                        onOpen(record.id);
                        onClose();
                      }}
                      record={record}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <div className="flex min-h-14 items-center justify-between gap-3 px-4 pb-2 text-text-secondary text-xs sm:px-5">
            <span className="min-w-0 text-pretty">{t("lifi.historyNote")}</span>
            {ended.length > 0 ? (
              <button
                className={cn(
                  "relative shrink-0 rounded font-semibold transition-colors duration-150 ease-standard before:absolute before:-inset-x-3 before:-inset-y-3.5 before:content-[''] hover:text-text-primary",
                  FOCUS_RING_CLASS
                )}
                onClick={() =>
                  bridgeTransferStore
                    .getState()
                    .clearTransfers(ended.map(({ id }) => id))
                }
                type="button"
              >
                {t("lifi.historyClear")}
              </button>
            ) : null}
          </div>
        </>
      )}
    </Modal>
  );
};

export default BridgeHistory;
