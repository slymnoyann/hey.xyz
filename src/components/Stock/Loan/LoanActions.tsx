import type { ReactNode } from "react";
import { ACTION_TILE } from "@/components/Shared/MoneySheet/actionTile";
import Skeleton from "@/components/Shared/Skeleton";
import { LOAN_ICONS } from "@/components/Stock/Loan/loanSigns";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import { formatLoanLimit } from "@/helpers/stockLoan/formatLoanLimit";
import { safeBorrowLimit } from "@/helpers/stockLoan/loanMath";
import type { StockLoanMarket } from "@/helpers/stockLoan/market";
import { isLoanOffered, MIN_LOAN_USDC } from "@/helpers/stockLoan/offers";
import {
  loanCollateralOf,
  type StockLoanPosition,
  usdcUnitsToNumber
} from "@/helpers/stockLoan/position";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import {
  type StockLoanTab,
  useStockLoanModalStore
} from "@/store/non-persisted/modal/useStockLoanModalStore";
import "@/components/Stock/stock.css";

interface LoanTileProps {
  isDisabled: boolean;
  /**
   * The step that matters most right now. Blue like the rest of the loan: in the
   * brand's red it stood under "Buy" as a second one of the same.
   */
  isMain: boolean;
  label: string;
  /** What to know before tapping, or why it cannot be tapped. */
  note: ReactNode;
  onSelect: () => void;
  tab: StockLoanTab;
}

/** A step of the loan as a button one cannot miss. */
const LoanTile = ({
  isDisabled,
  isMain,
  label,
  note,
  onSelect,
  tab
}: LoanTileProps) => {
  const Icon = LOAN_ICONS[tab];

  return (
    <button
      className={cn(
        ACTION_TILE.root,
        isMain ? "stock-loan-main" : "bg-surface-raised",
        FOCUS_RING_CLASS
      )}
      disabled={isDisabled}
      onClick={() => {
        hapticSelection();
        onSelect();
      }}
      type="button"
    >
      <span
        aria-hidden
        className={cn(
          ACTION_TILE.sign,
          isMain ? "bg-white/20" : "stock-loan-sign"
        )}
      >
        <Icon className="size-icon-lg" />
      </span>
      <span className={ACTION_TILE.label}>{label}</span>
      <span className={cn(ACTION_TILE.note, !isMain && "text-text-secondary")}>
        {note}
      </span>
    </button>
  );
};

interface LoanActionsProps {
  /** The wallet holds something that could be put up. */
  canPutUp?: boolean;
  className?: string;
  /** The stock whose page this is; the portfolio leaves the choice open. */
  contractAddress?: string;
  /** The terms are on their way, so nothing may be called closed yet. */
  isPending: boolean;
  market: StockLoanMarket | undefined;
  position: StockLoanPosition | undefined;
}

/**
 * Put up collateral, borrow, pay back: the three things one does with a loan,
 * always in the order they happen and always all three, for a visitor too. Who
 * has nothing to put up is told by the sheet what to buy first; a button that
 * waits for them to hold enough is one they never learn of.
 */
const LoanActions = ({
  canPutUp = false,
  className,
  contractAddress,
  isPending,
  market,
  position
}: LoanActionsProps) => {
  const { locale, t } = useLocale();
  const { openLoan } = useStockLoanModalStore();
  const collateral = loanCollateralOf(position, market);
  const collateralUsd = collateral.reduce(
    (sum, item) => sum + item.amount * item.priceUsd,
    0
  );
  const collateralDigits = collateralUsd >= 10 ? 0 : 2;
  const hasCollateral = Object.keys(position?.collateral ?? {}).length > 0;
  const debt = usdcUnitsToNumber(position?.debt ?? 0n);
  const hasDebt = debt > 0;
  const isOffered = isLoanOffered(market);
  /** USDC still to be had against what is put up already. */
  const room = isOffered
    ? safeBorrowLimit({
        availableUsdc: market.availableUsdc,
        collateral,
        debt
      })
    : 0;
  // Without the terms the sheet finds out, and says so if it cannot.
  const canBorrow =
    !market || (isOffered && (!hasDebt || room >= MIN_LOAN_USDC));
  const isNewcomer = !hasCollateral && !canPutUp;
  // The figures to come take two lines on a phone.
  const waiting = (
    <span className="flex @md:h-[1lh] h-[2lh] items-center">
      <Skeleton className="h-3 w-14 rounded" />
    </span>
  );

  const borrowNote = (): ReactNode => {
    if (!market) {
      return isPending ? waiting : t("common.retry");
    }

    if (!isOffered) {
      return t("stockLoan.lockedPaused");
    }

    if (!hasDebt) {
      return formatTranslation(t("stockLoan.cardRate"), {
        percent: formatLocaleNumber(
          market.borrowApy / 100,
          { maximumFractionDigits: 1, style: "percent" },
          locale
        )
      });
    }

    return canBorrow ? (
      <span className="stock-amount tabular-nums">
        {formatTranslation(t("stockLoan.upTo"), {
          value: `${formatLoanLimit(room, locale)} USDC`
        })}
      </span>
    ) : (
      t("stockLoan.borrowNeedsMore")
    );
  };

  return (
    <div className={cn("@container", className)}>
      {/* biome-ignore lint/a11y/useSemanticElements: three buttons that belong together; a fieldset would add a legend to the layout. */}
      <div
        aria-label={t("stockLoan.tabsAria")}
        className={ACTION_TILE.grid}
        role="group"
      >
        <LoanTile
          isDisabled={isNewcomer && !isOffered}
          isMain={false}
          label={t(
            hasCollateral ? "stockLoan.manageCollateral" : "stockLoan.putUp"
          )}
          note={
            collateralUsd > 0 ? (
              <span className="stock-amount tabular-nums">
                {formatTranslation(t("stockLoan.collateralNote"), {
                  amount: formatStockCurrency(collateralUsd, locale, {
                    maximumFractionDigits: collateralDigits,
                    minimumFractionDigits: collateralDigits
                  })
                })}
              </span>
            ) : hasCollateral && isPending ? (
              waiting
            ) : (
              t("stockLoan.keepsShares")
            )
          }
          onSelect={() => openLoan({ contractAddress, tab: "collateral" })}
          tab="collateral"
        />
        <LoanTile
          isDisabled={!canBorrow}
          isMain={!hasDebt && canBorrow}
          label={t("stockLoan.borrowTab")}
          note={borrowNote()}
          onSelect={() => openLoan({ contractAddress, tab: "borrow" })}
          tab="borrow"
        />
        <LoanTile
          isDisabled={!hasDebt}
          isMain={hasDebt}
          label={t("stockLoan.repayTab")}
          note={t(
            hasDebt || isNewcomer ? "stockLoan.noDueDate" : "stockLoan.noDebt"
          )}
          onSelect={() => openLoan({ tab: "repay" })}
          tab="repay"
        />
      </div>
    </div>
  );
};

export default LoanActions;
