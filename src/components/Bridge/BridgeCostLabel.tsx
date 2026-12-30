import { type BridgeCost, bridgeCostTone } from "@/helpers/bridge/cost";
import { formatAboutUsd } from "@/helpers/bridge/format";
import cn from "@/helpers/cn";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { formatUsdLabel } from "@/helpers/lifi/amount";
import { useLocale } from "@/hooks/useLocale";
import type { Locale } from "@/i18n/types";

export type ShownCost = BridgeCost;

const TONE_CLASS = {
  danger: "text-danger-text",
  plain: "text-text-primary",
  warning: "text-warning-text"
} as const;

/** Below this a share says less than the dollars beside it. */
const MIN_PERCENT = 0.1;

export const formatCostPercent = (percent: number, locale: Locale): string =>
  formatLocaleNumber(
    percent / 100,
    { maximumFractionDigits: percent < 10 ? 1 : 0, style: "percent" },
    locale
  );

export const formatCostUsd = (usd: number, locale: Locale): string =>
  formatUsdLabel(usd, locale) || "$0";

/** What the way takes, in dollars and as a share of the money. */
const BridgeCostLabel = ({ cost }: { cost: ShownCost | null }) => {
  const { locale } = useLocale();

  return cost === null ? (
    "—"
  ) : (
    <span className={cn(TONE_CLASS[bridgeCostTone(cost)])}>
      {formatAboutUsd(cost.usd, locale)}
      {cost.percent >= MIN_PERCENT
        ? ` (${formatCostPercent(cost.percent, locale)})`
        : null}
    </span>
  );
};

export default BridgeCostLabel;
