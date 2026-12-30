import { Cog6ToothIcon } from "@heroicons/react/24/outline";
import Segments from "@/components/Shared/UI/Segments";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { useLocale } from "@/hooks/useLocale";

/**
 * One coin for another, on one network or across two: which of them it is follows
 * from what is picked, and nobody has to say so first. Or coins for the network
 * fee, on several networks at once.
 */
export type BridgeMode = "exchange" | "gas";

/** Two words beside a short one. */
const TAB_SHARES = [3, 2];

const BridgeTabs = ({
  hasOwnSettings,
  mode,
  onModeChange,
  onOpenSettings
}: {
  /** Something in there is not as it comes. */
  hasOwnSettings: boolean;
  mode: BridgeMode;
  onModeChange: (mode: BridgeMode) => void;
  onOpenSettings: () => void;
}) => {
  const { t } = useLocale();

  return (
    <div className="flex items-center gap-2">
      <Segments
        active={mode}
        ariaLabel={t("lifi.modeLabel")}
        className="min-w-0 flex-1"
        isDense
        isTall
        onSelect={onModeChange}
        options={[
          { key: "exchange" as const, label: t("lifi.exchangeTab") },
          { key: "gas" as const, label: t("lifi.gasTab") }
        ]}
        shares={TAB_SHARES}
      />
      <button
        aria-label={t("lifi.settings")}
        className={cn(
          "relative flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-inset text-text-secondary transition-colors duration-150 ease-standard hover:bg-fill-control hover:text-text-primary dark:bg-surface-canvas dark:hover:bg-fill-control",
          FOCUS_RING_CLASS
        )}
        onClick={onOpenSettings}
        type="button"
      >
        <Cog6ToothIcon aria-hidden className="size-icon-lg" />
        {hasOwnSettings ? (
          <span
            aria-hidden
            className="motion-fade-in absolute top-2.5 right-2.5 size-2 rounded-full bg-brand-500 ring-2 ring-surface-inset dark:ring-surface-canvas"
          />
        ) : null}
      </button>
    </div>
  );
};

export default BridgeTabs;
