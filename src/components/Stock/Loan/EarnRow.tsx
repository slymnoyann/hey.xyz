import { ChevronRightIcon } from "@heroicons/react/24/outline";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import type { StockLoanMarket } from "@/helpers/stockLoan/market";
import {
  type StockLoanPosition,
  usdcUnitsToNumber
} from "@/helpers/stockLoan/position";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useStockLoanModalStore } from "@/store/non-persisted/modal/useStockLoanModalStore";

/** Idle USDC worth naming. */
const MIN_IDLE_USDC = 10;

/**
 * The other side of the same market: USDC lent to those who borrow against their
 * stocks. The reader's deposit, or what theirs would earn.
 */
const EarnRow = ({
  isFirst,
  market,
  position
}: {
  /** Nothing stands above it in the card. */
  isFirst: boolean;
  market: StockLoanMarket | undefined;
  position: StockLoanPosition | undefined;
}) => {
  const { locale, t } = useLocale();
  const { openLend } = useStockLoanModalStore();
  const lent = usdcUnitsToNumber(position?.lent ?? 0n);
  const idle = usdcUnitsToNumber(position?.usdcBalance ?? 0n);
  const hasDeposit = lent > 0;

  // A deposit stays in reach whatever the market or the region says now.
  if (!hasDeposit && !(market?.isRegionAllowed && market.isLendable)) {
    return null;
  }

  const usdc = (value: number, digits: number) =>
    `${formatLocaleNumber(value, { maximumFractionDigits: digits, minimumFractionDigits: digits }, locale)} USDC`;
  const note = hasDeposit
    ? usdc(lent, 2)
    : idle >= MIN_IDLE_USDC
      ? formatTranslation(t("stockLoan.inWallet"), {
          amount: usdc(Math.floor(idle), 0)
        })
      : null;

  return (
    <button
      className={cn(
        "flex min-h-15 w-full items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors duration-150 ease-standard hover:bg-surface-hover sm:px-5",
        !isFirst && "border-border-subtle border-t",
        FOCUS_RING_CLASS
      )}
      onClick={() => {
        hapticSelection();
        openLend();
      }}
      type="button"
    >
      <img
        alt=""
        className="size-8 shrink-0"
        height={32}
        src="/tokens/usdc.svg"
        width={32}
      />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-text-primary">
          {t(hasDeposit ? "stockLoan.lendBalance" : "stockLoan.lendOffer")}
        </span>
        {note ? (
          <span className="stock-amount block text-text-secondary text-xs tabular-nums">
            {note}
          </span>
        ) : null}
      </span>
      {market ? (
        <span className="shrink-0 font-semibold text-success-text tabular-nums">
          {formatTranslation(t("stockLoan.lendRate"), {
            percent: formatLocaleNumber(
              market.supplyApy / 100,
              { maximumFractionDigits: 1, style: "percent" },
              locale
            )
          })}
        </span>
      ) : null}
      <ChevronRightIcon
        aria-hidden
        className="size-icon-sm shrink-0 text-text-tertiary"
      />
    </button>
  );
};

export default EarnRow;
