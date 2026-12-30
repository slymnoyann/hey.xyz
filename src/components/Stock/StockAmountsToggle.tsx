import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { useLocale } from "@/hooks/useLocale";
import { useStockPrivacyStore } from "@/store/persisted/useStockPrivacyStore";

/** Blurs what the reader owns, on every stock page at once. */
const StockAmountsToggle = () => {
  const { t } = useLocale();
  const { areAmountsHidden, toggleAmounts } = useStockPrivacyStore();
  const label = t(
    areAmountsHidden
      ? "stock.browse.pnlShowAmounts"
      : "stock.browse.hideAmounts"
  );
  const Icon = areAmountsHidden ? EyeSlashIcon : EyeIcon;

  return (
    <button
      aria-label={label}
      aria-pressed={areAmountsHidden}
      className={cn(
        "relative inline-flex size-6 shrink-0 items-center justify-center rounded-full text-text-tertiary transition-[background-color,color,transform] duration-150 ease-standard before:absolute before:-inset-2.5 before:content-[''] hover:bg-surface-hover hover:text-text-primary active:scale-90 motion-reduce:active:scale-100",
        FOCUS_RING_CLASS
      )}
      onClick={() => {
        hapticSelection();
        toggleAmounts();
      }}
      title={label}
      type="button"
    >
      <Icon aria-hidden className="size-icon-xs" />
    </button>
  );
};

export default StockAmountsToggle;
