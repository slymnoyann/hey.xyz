import Toggle from "@/components/Shared/UI/Toggle";
import { formatWholeUsd } from "@/helpers/bridge/format";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

export interface GasTopUpOffer {
  /** Whether the route on screen brings it along. */
  isIncluded: boolean;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
  /** What someone arriving there needs coins of. */
  symbol: string;
  usd: number;
}

/** Coins for the first network fee on the other side, for whoever has none. */
const TopUpRow = ({
  isIncluded,
  isOn,
  onChange,
  symbol,
  usd
}: GasTopUpOffer) => {
  const { locale, t } = useLocale();
  const amount = formatWholeUsd(usd, locale);

  return (
    <div className="motion-fade-in flex min-h-11 items-center justify-between gap-3 px-3.25 text-xs">
      <span className="min-w-0">
        <span className="block truncate font-medium text-text-primary">
          {formatTranslation(t("lifi.topUp"), { amount, symbol })}
        </span>
        <span className="block truncate text-text-secondary">
          {isOn && !isIncluded
            ? t("lifi.topUpMissing")
            : formatTranslation(t("lifi.topUpHint"), { symbol })}
        </span>
      </span>
      <Toggle
        ariaLabel={formatTranslation(t("lifi.topUp"), { amount, symbol })}
        on={isOn}
        setOn={onChange}
      />
    </div>
  );
};

export default TopUpRow;
