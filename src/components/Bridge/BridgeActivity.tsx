import { XMarkIcon } from "@heroicons/react/24/outline";
import type {
  BridgeRecord,
  BridgeTransferState
} from "@/helpers/bridge/transferRecord";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import { bridgeTransferStore } from "@/store/persisted/useBridgeTransferStore";
import TransferRow, { STATE_LABELS, wayColors } from "./TransferRow";
import { STAGE_OF } from "./useBridgeTransfer";

/** More at once than anyone follows; the history has the rest. */
const SHOWN = 2;

const isNews = ({
  isSeen,
  state
}: {
  isSeen: boolean;
  state: BridgeTransferState;
}): boolean => state === "PENDING" || (state !== "STALE" && !isSeen);

/**
 * What is still on its way while the next transfer is being filled in, and what
 * has arrived since. A tap opens it; one that has ended can be put away.
 */
const BridgeActivity = ({
  onOpen,
  records
}: {
  onOpen: (id: string) => void;
  records: BridgeRecord[];
}) => {
  const { t } = useLocale();
  const news = records.filter(isNews).slice(0, SHOWN);

  return news.map((record) => {
    const hasEnded = record.state !== "PENDING";

    return (
      <section
        aria-label={t(STATE_LABELS[record.state])}
        className={cn(
          SURFACE_CARD_CLASS,
          "bridge-news relative overflow-hidden"
        )}
        data-bridge-stage={STAGE_OF[record.state]}
        key={record.id}
        style={wayColors(record)}
      >
        <TransferRow
          className={cn("px-4 py-3 sm:px-5", hasEnded && "pr-13 sm:pr-14")}
          isNews
          onClick={() => onOpen(record.id)}
          record={record}
        />
        {hasEnded ? (
          <button
            aria-label={t("common.accessibility.dismiss")}
            className={cn(
              "absolute top-1/2 right-1.5 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-text-tertiary transition-colors duration-150 ease-standard hover:text-text-primary",
              FOCUS_RING_CLASS
            )}
            onClick={() =>
              bridgeTransferStore
                .getState()
                .updateTransfer(record.id, { isSeen: true })
            }
            type="button"
          >
            <XMarkIcon aria-hidden className="size-icon-md" />
          </button>
        ) : (
          <div
            aria-hidden
            className="bridge-line absolute! pointer-events-none inset-x-0 bottom-0"
          >
            <span className="bridge-light" />
          </div>
        )}
      </section>
    );
  });
};

export default BridgeActivity;
