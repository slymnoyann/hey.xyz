import { ArrowPathIcon } from "@heroicons/react/24/outline";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import type { BridgeBalance } from "./useBridgeBalance";

/** As much to touch as the row above and the coin below leave to it. */
const TOUCH_CLASS =
  "relative before:absolute before:-inset-x-2.5 before:-top-3.5 before:-bottom-2 before:content-['']";

/** What the wallet holds; a tap sends all of it. */
const BalanceLine = ({
  balance: { balance, refresh, state },
  isTooMuch,
  onMax,
  text
}: {
  balance: BridgeBalance;
  isTooMuch: boolean;
  /** Absent where all of it is not a sum to send. */
  onMax?: () => void;
  /** In the unit that is on, or dots. */
  text: string;
}) => {
  const { t } = useLocale();

  if (state === "none") {
    return null;
  }

  if (state === "error") {
    return (
      <button
        className={cn(
          "flex min-w-0 items-center gap-1 text-text-secondary text-xs transition-colors duration-150 ease-standard hover:text-text-primary",
          TOUCH_CLASS,
          FOCUS_RING_CLASS
        )}
        onClick={refresh}
        type="button"
      >
        <span className="truncate">{t("lifi.balanceFailed")}</span>
        <ArrowPathIcon aria-hidden className="size-icon-xs shrink-0" />
      </button>
    );
  }

  if (balance === null) {
    return <span aria-hidden className="shimmer h-3 w-20 rounded" />;
  }

  return (
    <button
      aria-busy={state === "loading"}
      className={cn(
        "min-w-0 text-xs tabular-nums transition-[color,opacity] duration-150 ease-standard aria-busy:opacity-60",
        isTooMuch
          ? "text-danger-text"
          : "text-text-secondary hover:text-text-primary",
        TOUCH_CLASS,
        FOCUS_RING_CLASS
      )}
      disabled={!onMax || state !== "ready" || balance === 0n}
      onClick={onMax}
      type="button"
    >
      {/* Cut short in here: on the button it would cut its touch area too. */}
      <span className="block truncate">
        {formatTranslation(t("lifi.balance"), { amount: text })}
      </span>
    </button>
  );
};

export default BalanceLine;
